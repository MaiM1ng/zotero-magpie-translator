import * as MagpieClient from "../providers/client.ts";
import { button, el, message } from "../utils/dom.ts";
import type { Task } from "../types.ts";
import { job } from "../utils/jobs.ts";
import { credential, profile, state, pref } from "../services/config.ts";
export const panels = new Map<Document, () => void>();
export function show(doc: Document, text: string, task: Task) {
  panels.get(doc)?.();
  const config = profile(state());
  const box = el(
    doc.body,
    "aside",
    "",
    "position:fixed;right:16px;bottom:18px;z-index:2147483647;width:min(390px,90vw);box-sizing:border-box;padding:14px;max-height:85vh;overflow:auto;border:1px solid #8886;border-radius:12px;color-scheme:light dark;color:CanvasText;background:Canvas;box-shadow:0 6px 28px #0003;font:14px/1.6 system-ui;text-align:left;user-select:text",
  );
  const head = el(box, "div", "", "display:flex;align-items:center;gap:8px");
  const label = task === "translate" ? "翻译" : "解释";
  el(head, "strong", label);
  const picker = button(head, "", () => {
    if (list.hidden) void loadModels();
    else hideModels();
  });
  picker.style.cssText +=
    ";flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left";
  picker.setAttribute("aria-label", "切换" + label + "模型");
  button(head, "关闭", close);
  const list = el(
    box,
    "div",
    "",
    "max-height:28vh;overflow:auto;margin-top:8px",
  );
  list.hidden = true;
  function updatePicker() {
    picker.textContent = "▾  " + (config[task] || "选择模型");
    picker.title = config[task] || "选择模型";
    picker.setAttribute("aria-expanded", String(!list.hidden));
  }
  updatePicker();
  const output = el(
    box,
    "div",
    "",
    "white-space:pre-wrap;overflow-wrap:anywhere;max-height:42vh;overflow:auto;margin:10px 0;user-select:text",
  );
  const footer = el(box, "div", "", "display:flex;gap:8px;align-items:center");
  const status = el(footer, "span", "正在连接…", "flex:1;font-size:12px");
  let generation: ReturnType<typeof job> | undefined;
  let loading: ReturnType<typeof job> | undefined;
  let resultModel = "";
  function hideModels() {
    loading?.close();
    loading = undefined;
    list.hidden = true;
    list.replaceChildren();
    updatePicker();
  }
  function close() {
    hideModels();
    generation?.close();
    generation = undefined;
    doc.defaultView?.removeEventListener("pagehide", close);
    box.remove();
    panels.delete(doc);
  }
  panels.set(doc, close);
  doc.defaultView!.addEventListener("pagehide", close, { once: true });
  const stop = button(footer, "停止", () => {
    generation?.close();
    generation = undefined;
    status.textContent = "已停止";
    controls();
  });
  const run = button(footer, label, generate);
  const copy = button(footer, "复制", () => {
    Components.classes["@mozilla.org/widget/clipboardhelper;1"]
      .getService(Components.interfaces.nsIClipboardHelper)
      .copyString(output.textContent);
    status.textContent = "已复制";
  });
  copy.disabled = true;

  function controls() {
    stop.hidden = !generation;
    run.hidden = !!generation || !config[task];
    run.textContent = resultModel ? "重新" + label : label;
  }
  function currentProfile() {
    const saved = state();
    const current = profile(saved);
    if (
      current.provider !== config.provider ||
      MagpieClient.base(current) !== MagpieClient.base(config)
    )
      throw Error("服务已更改，请重新划词");
    return { saved, current };
  }
  function selectModel(id: string) {
    if (id === config[task]) return hideModels();
    try {
      const { saved, current } = currentProfile();
      current[task] = id;
      Zotero.Prefs.set(
        pref,
        JSON.stringify({ ...saved, [current.provider]: current }),
        true,
      );
      generation?.close();
      generation = undefined;
      config[task] = id;
      hideModels();
      controls();
      status.textContent = output.textContent
        ? "上次结果 · " + resultModel
        : "已选模型，点击" + label;
    } catch (e) {
      list.textContent = message(e);
    }
  }

  async function loadModels() {
    list.hidden = false;
    updatePicker();
    list.textContent = "正在获取模型…";
    const request = (loading = job(12000));
    try {
      currentProfile();
      const key = await credential(config);
      const models = await MagpieClient.models(config, key, request.signal);
      if (loading !== request) return;
      list.replaceChildren();
      if (!models.length) throw Error("暂无可用模型");
      for (const model of models) {
        const chosen = model.id === config[task];
        const row = button(list, (chosen ? "✓ " : "") + model.label, () =>
          selectModel(model.id),
        );
        row.title = model.id;
        row.style.cssText +=
          ";display:block;width:100%;text-align:left;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin:2px 0";
        if (chosen) row.style.fontWeight = "bold";
      }
    } catch (e) {
      if (loading !== request) return;
      list.textContent =
        (request.signal.aborted ? "获取超时" : message(e)) +
        "。可在设置中手填模型 ID。";
      button(list, "重试", loadModels);
    } finally {
      if (loading === request) loading = undefined;
      request.close();
    }
  }

  async function generate() {
    if (generation || !config[task]) return;
    hideModels();
    const request = (generation = job(120000));
    controls();
    status.textContent = "正在连接…";
    let started = false;
    try {
      const { current } = currentProfile();
      const key = await credential(current);
      if (generation !== request) return;
      const model = config[task];
      await MagpieClient.chat(
        { ...current, [task]: model },
        key,
        task,
        text,
        request.signal,
        (part) => {
          if (generation !== request || request.signal.aborted) return;
          if (!started) {
            output.replaceChildren();
            resultModel = model;
            started = true;
          }
          output.append(part);
          copy.disabled = false;
          status.textContent = "生成中…";
        },
      );
      if (generation === request) status.textContent = "完成";
    } catch (e) {
      if (generation === request)
        status.textContent =
          (request.signal.aborted ? "请求超时" : message(e)) +
          (!started && resultModel ? " · 保留上次结果" : "");
    } finally {
      if (generation === request) {
        generation = undefined;
        controls();
      }
      request.close();
    }
  }
  controls();
  if (config[task]) void generate();
  else {
    status.textContent = "请先选择" + label + "模型";
    void loadModels();
  }
}
