// テストで使う、<dialog> の showModal() と close() の最小の代わり（Dialog と Drawer のテストで共有する）。
// jsdom の <dialog> は showModal() と close() を持たない。ブラウザの振る舞いのうち、
// テストに要る分だけを足す：open の切り替え、close イベント、Escキーで cancel から close へ進むこと
export function installDialogPolyfill() {
  const proto = HTMLDialogElement.prototype;
  if (typeof proto.showModal === "function") return;
  proto.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  document.addEventListener("keydown", event => {
    const dialog = document.querySelector<HTMLDialogElement>("dialog[open]");
    if (event.key !== "Escape" || !dialog) return;
    if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
  });
}
