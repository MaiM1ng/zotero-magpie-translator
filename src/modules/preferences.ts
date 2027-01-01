import * as MagpieClient from "../providers/client.ts";
import { button, el, message } from "../utils/dom.ts";
import type { Config, Provider, Task } from "../types.ts";
import { job } from "../utils/jobs.ts";
import {
  credential,
  profile,
  state,
  defaults,
  pref,
} from "../services/config.ts";
export function settings(root: HTMLElement) {
  root.replaceChildren();
  el(root, "h2", "Magpie Translator · 喜鹊翻译");
  const provider = el(root, "select");
  function option(select: HTMLSelectElement, value: string, label: string) {
    el(select, "option", label).value = value;
  }
  option(provider, "magpie", "本机 Magpie");
  option(provider, "custom", "自定义 OpenAI 兼容 API");
  provider.value = state().active;
  const form = el(root, "div", "", "display:grid;gap:10px;margin-top:16px");
  let pending: ReturnType<typeof job> | null = null;
  function render() {
    pending?.close();
    pending = null;
    form.replaceChildren();
    const config = profile(state(), provider.value as Provider);
    const custom = provider.value === "custom";
    function field(label: string, value: string, type = "text") {
      const wrap = el(form, "label", label, "display:grid;gap:4px");
      const input = el(
        wrap,
        type === "textarea" ? "textarea" : "input",
        "",
        "width:100%;box-sizing:border-box;padding:6px",
      );
      if ("rows" in input) input.rows = 3;
      else input.type = type;
      input.value = value;
      return input;
    }
    const address = custom
      ? field(
          "Base URL（含 API 路径，如 https://api.example.com/v1）",
          config.url,
        )
      : field("本机端口", config.port);
    let secret: HTMLInputElement | HTMLTextAreaElement | undefined;
    if (custom) {
      secret = field("API Key（留空沿用该地址已保存的密钥）", "", "password");
      secret.autocomplete = "off";
      address.oninput = () => {
        secret!.value = "";
      };
    }
    const actions = el(form, "div", "", "display:flex;gap:8px");
    const status = el(
      form,
      "div",
      "可手填模型 ID，或获取列表后选择。",
      "font-size:13px",
    );
    status.setAttribute("role", "status");
    type Field = Task | `${Task}Prompt`;
    const fields = {} as Record<Field, HTMLInputElement | HTMLTextAreaElement>;
    const menus = new Map<
      HTMLSelectElement,
      HTMLInputElement | HTMLTextAreaElement
    >();
    for (const [task, name] of [
      ["translate", "翻译"],
      ["explain", "解释"],
    ] as const) {
      const input = (fields[task] = field(name + "模型 ID", config[task]));
      const menu = el(form, "select");
      option(menu, "", "获取模型后可在此选择");
      menu.disabled = true;
      input.addEventListener("input", () => {
        menu.value = input.value;
      });
      menu.onchange = () => {
        if (menu.value) input.value = menu.value;
      };
      menu.setAttribute("aria-label", name + "可用模型");
      menus.set(menu, input);
      fields[`${task}Prompt`] = field(
        name + "提示词",
        config[`${task}Prompt`],
        "textarea",
      );
    }
    function read() {
      const next: Config = {
        ...config,
        [custom ? "url" : "port"]: address.value.trim(),
      };
      MagpieClient.base(next);
      for (const [name, input] of Object.entries(fields))
        next[name as Field] = input.value.trim() || defaults[name as Field];
      return next;
    }
    async function refresh() {
      pending?.close();
      const request = (pending = job(12000));
      status.textContent = "正在获取模型…";
      try {
        const next = read();
        const key = secret?.value.trim() || (await credential(next));
        const items = await MagpieClient.models(next, key, request.signal);
        if (pending !== request) return;
        for (const [menu, input] of menus) {
          menu.replaceChildren();
          option(menu, "", "选择可用模型…");
          for (const item of items) option(menu, item.id, item.label);
          menu.disabled = !items.length;
          menu.value = items.some((item) => item.id === input.value)
            ? input.value
            : "";
        }
        status.textContent = items.length
          ? "已获取 " + items.length + " 个模型，请选择后保存。"
          : "服务未返回模型，请检查配置或手填模型 ID。";
      } catch (e) {
        if (pending === request)
          status.textContent = request.signal.aborted ? "获取超时" : message(e);
      } finally {
        request.close();
      }
    }
    address.addEventListener("input", () => {
      pending?.close();
      pending = null;
      for (const menu of menus.keys()) {
        menu.replaceChildren();
        option(menu, "", "请重新获取模型");
        menu.disabled = true;
      }
      status.textContent = "地址已变更，请确认模型和密钥。";
    });
    button(actions, "获取模型", refresh);
    if (custom)
      button(actions, "删除该地址的密钥", async () => {
        try {
          await credential(read(), "");
          secret!.value = "";
          status.textContent = "密钥已清除";
        } catch (e) {
          status.textContent = message(e);
        }
      });
    el(
      form,
      "small",
      "点击翻译或解释时，仅发送选区和提示词。Magpie 可能将内容转发给云端模型。",
    );
    button(form, "保存并使用此服务", async () => {
      try {
        const next = read();
        if (secret?.value.trim()) await credential(next, secret.value.trim());
        if (secret) secret.value = "";
        Zotero.Prefs.set(
          pref,
          JSON.stringify({
            ...state(),
            active: next.provider,
            [next.provider]: next,
          }),
          true,
        );
        status.textContent = "已保存";
      } catch (e) {
        status.textContent = message(e);
      }
    });
    if (!custom) refresh();
  }
  provider.onchange = render;
  root.addEventListener("unload", () => pending?.close(), { once: true });
  render();
}
