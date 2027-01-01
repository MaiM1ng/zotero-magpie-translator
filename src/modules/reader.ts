import { button } from "../utils/dom.ts";
import { show } from "./popup.ts";
export const toolbars = new Set<HTMLElement>();
interface SelectionEvent {
  doc: Document;
  params: { annotation?: { text?: string } };
  append: (node: HTMLElement) => void;
}
export function selection({ doc, params, append }: SelectionEvent) {
  const text = params.annotation?.text?.trim();
  if (!text) return;
  for (const old of toolbars) if (!old.isConnected) toolbars.delete(old);
  const bar = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
  bar.style.cssText = "display:flex;gap:6px;padding:5px;font:13px system-ui";
  toolbars.add(bar);
  button(bar, "翻译", () => show(doc, text, "translate"));
  button(bar, "解释", () => show(doc, text, "explain"));
  append(bar);
}
