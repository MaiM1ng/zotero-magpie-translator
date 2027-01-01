import * as MagpieClient from "../providers/client.ts";
import { button, el, message } from "../utils/dom.ts";
import type { Task } from "../types.ts";
import { job, jobs } from "../utils/jobs.ts";
import { credential, profile, state } from "../services/config.ts";
export const panels = new Map<Document, () => void>();
export async function show(doc: Document, text: string, task: Task) {
  panels.get(doc)?.();
  const config = profile(state());
  const box = el(
    doc.body,
    "aside",
    "",
    "position:fixed;right:16px;bottom:18px;z-index:2147483647;width:min(390px,90vw);box-sizing:border-box;padding:14px;border:1px solid #8886;border-radius:12px;color-scheme:light dark;color:CanvasText;background:Canvas;box-shadow:0 6px 28px #0003;font:14px/1.6 system-ui;text-align:left;user-select:text",
  );
  const head = el(box, "div", "", "display:flex;align-items:center;gap:8px");
  el(head, "strong", task === "translate" ? "翻译" : "解释");
  el(
    head,
    "span",
    config[task] || "尚未设置模型",
    "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.7;font-size:12px",
  );
  const output = el(
    box,
    "div",
    "",
    "white-space:pre-wrap;overflow-wrap:anywhere;max-height:42vh;overflow:auto;margin:10px 0;user-select:text",
  );
  const footer = el(box, "div", "", "display:flex;gap:8px;align-items:center");
  const status = el(footer, "span", "正在连接…", "flex:1;font-size:12px");
  const request = job(120000);
  function close() {
    request.close();
    doc.defaultView?.removeEventListener("pagehide", close);
    box.remove();
    panels.delete(doc);
  }
  panels.set(doc, close);
  doc.defaultView!.addEventListener("pagehide", close, { once: true });
  button(head, "关闭", close);
  const stop = button(footer, "停止", () => {
    request.close();
    status.textContent = "已停止";
    stop.remove();
  });
  const copy = button(footer, "复制", () => {
    Components.classes["@mozilla.org/widget/clipboardhelper;1"]
      .getService(Components.interfaces.nsIClipboardHelper)
      .copyString(output.textContent);
    status.textContent = "已复制";
  });
  copy.disabled = true;
  try {
    const key = await credential(config);
    await MagpieClient.chat(config, key, task, text, request.signal, (part) => {
      if (request.signal.aborted) return;
      output.append(part);
      copy.disabled = false;
      status.textContent = "生成中…";
    });
    if (!request.signal.aborted) status.textContent = "完成";
  } catch (e) {
    if (jobs.has(request))
      status.textContent = request.signal.aborted ? "请求超时" : message(e);
  } finally {
    stop.remove();
    request.close();
  }
}
