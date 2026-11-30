// テストで使う、Popover API の最小の代わり（Menu と Popover のテストで共有する）。
// jsdom は Popover API を持たない（[popover] を隠す既定のスタイルだけを持つ）。
// 開閉、toggle イベント、popovertarget の押下、開いている間の表示だけを、最小の形で補う。
// 外を押したときに閉じること（light dismiss）は補わない。テストでは hidePopover() を呼んで代える
const openPopovers = new WeakSet<HTMLElement>();

function dispatchToggle(el: HTMLElement, type: "beforetoggle" | "toggle", newState: "open" | "closed") {
  el.dispatchEvent(Object.assign(new Event(type), { newState, oldState: newState === "open" ? "closed" : "open" }));
}

function showPopover(this: HTMLElement) {
  if (openPopovers.has(this)) return;
  dispatchToggle(this, "beforetoggle", "open");
  openPopovers.add(this);
  this.setAttribute("data-popover-open", "");
  dispatchToggle(this, "toggle", "open");
}

function hidePopover(this: HTMLElement) {
  if (!openPopovers.has(this)) return;
  dispatchToggle(this, "beforetoggle", "closed");
  openPopovers.delete(this);
  this.removeAttribute("data-popover-open");
  dispatchToggle(this, "toggle", "closed");
}

function togglePopover(this: HTMLElement) {
  if (openPopovers.has(this)) hidePopover.call(this);
  else showPopover.call(this);
  return openPopovers.has(this);
}

function invokePopoverTarget(e: Event) {
  const invoker = (e.target as Element).closest("[popovertarget]");
  if (!invoker) return;
  const target = document.getElementById(invoker.getAttribute("popovertarget") ?? "");
  if (target) togglePopover.call(target);
}

// 開いているか
export function isPopoverOpen(el: HTMLElement | null): boolean {
  return el !== null && openPopovers.has(el);
}

// describe の外（テストのファイルの先頭）で呼ぶ。ファイルのテストの前に補い、後で元に戻す
export function installPopoverPolyfill(): void {
  const style = document.createElement("style");
  style.textContent = "[data-popover-open] { display: block !important; }";
  const original = {
    showPopover: HTMLElement.prototype.showPopover,
    hidePopover: HTMLElement.prototype.hidePopover,
    togglePopover: HTMLElement.prototype.togglePopover,
  };

  beforeAll(() => {
    Object.assign(HTMLElement.prototype, { showPopover, hidePopover, togglePopover });
    document.addEventListener("click", invokePopoverTarget);
    document.head.append(style);
  });

  afterAll(() => {
    Object.assign(HTMLElement.prototype, original);
    document.removeEventListener("click", invokePopoverTarget);
    style.remove();
  });
}
