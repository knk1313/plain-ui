// 開いたボタンの近くに popover を置く処理（Menu と Popover で共有する）。
// 位置は CSS の anchor positioning（position-area）で決め、対応しないブラウザでだけ、ここで計算して置く。
// position-area のクラスは、Tailwind が読み取れるように、使う部品の側にそのまま書く（lib/ は @source の外にあるため）

// anchor positioning に対応しているか
export function supportsAnchorPositioning(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

// 対応しないブラウザで、開く直前（beforetoggle で開くとき）に呼ぶ。
// ボタンの真下に、ボタンの左端に合わせて置く（popover は position: fixed）。対応していれば何もしない
export function placeBelowAnchor(popover: HTMLElement, anchor: HTMLElement | null): void {
  if (supportsAnchorPositioning()) return;
  const rect = anchor?.getBoundingClientRect();
  if (!rect) return;
  popover.style.top = `${rect.bottom}px`;
  popover.style.left = `${rect.left}px`;
}
