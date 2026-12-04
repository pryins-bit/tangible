export function studyElement<T extends keyof HTMLElementTagNameMap>(tag: T, className: string, text?: string): HTMLElementTagNameMap[T] {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function studyButton(text: string, onClick: () => void): HTMLButtonElement {
  const btn = studyElement("button", "xv-study-button", text);
  btn.type = "button";
  btn.onclick = onClick;
  return btn;
}
