import type { Config, Saved } from "../types.ts";
import * as MagpieClient from "../providers/client.ts";
export const pref = "extensions.zotero.magpieReader.settings";
export const defaults: Config = {
  provider: "magpie",
  port: "3425",
  url: "",
  translate: "",
  explain: "",
  translatePrompt:
    "把学术文献选段翻译为简体中文，保留公式、引用与关键术语。只输出译文。",
  explainPrompt:
    "用简体中文解释这段文献。先概括主旨，再解释关键术语和推理。必要时举例，明确说明缺少的上下文。",
};
const host = "chrome://zotero-magpie";
export function state(): Saved {
  const raw = Zotero.Prefs.get(pref, true);
  if (typeof raw !== "string" || !raw.trim()) return { active: "magpie" };
  try {
    const saved = JSON.parse(raw);
    if (saved?.active === "magpie" || saved?.active === "custom") return saved;
  } catch {
    // Invalid preferences must not prevent opening the settings pane.
  }
  return { active: "magpie" };
}
export function profile(saved: Saved, provider = saved.active) {
  return { ...defaults, ...saved[provider], provider };
}
export async function credential(config: Config, replacement?: string) {
  if (config.provider === "magpie") return "";
  const realm = MagpieClient.base(config);
  const [old] = await Services.logins.searchLoginsAsync({
    origin: host,
    httpRealm: realm,
  });
  if (replacement === undefined) return old?.password || "";
  if (!replacement) {
    if (old) await Services.logins.removeLoginAsync(old);
    return "";
  }
  const next = Components.classes[
    "@mozilla.org/login-manager/loginInfo;1"
  ].createInstance(Components.interfaces.nsILoginInfo);
  next.init(host, null, realm, "API Key", replacement, "", "");
  if (old) await Services.logins.modifyLoginAsync(old, next);
  else await Services.logins.addLoginAsync(next);
  return replacement;
}
