export function el<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text = "",
  css = "",
) {
  const node = parent.ownerDocument.createElementNS(
    "http://www.w3.org/1999/xhtml",
    tag,
  ) as HTMLElementTagNameMap[K];
  node.textContent = text;
  node.style.cssText = css;
  parent.append(node);
  return node;
}
export function button(parent: HTMLElement, label: string, action: () => void) {
  const b = el(
    parent,
    "button",
    label,
    "font:inherit;color:inherit;background:transparent;border:1px solid #8886;border-radius:6px;padding:4px 9px;cursor:pointer;width:auto;height:auto",
  );
  b.type = "button";
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    action();
  });
  return b;
}
export function message(e: unknown) {
  return !(e instanceof Error)
    ? "操作失败"
    : e instanceof SyntaxError
      ? "服务响应格式错误"
      : e.message || "操作失败";
}
