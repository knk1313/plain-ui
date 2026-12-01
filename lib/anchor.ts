// 開いたボタンや対象の近くに popover を置く処理（Menu、Popover、Tooltip、Combobox、ComposerPanel で共有する）。
// 位置は CSS の anchor positioning（position-area）で決め、対応しないブラウザでだけ、ここで計算して置く。
// position-area のクラスは、Tailwind が読み取れるように、使う部品の側にそのまま書く（lib/ は @source の外にあるため）

// anchor positioning に対応しているか
export function supportsAnchorPositioning(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

export interface PlaceBelowAnchorOptions {
  /** 横の揃え。start は対象の左端に合わせ、center は対象の中央に合わせる。既定は start */
  align?: "start" | "center";
  /** 対象との間の隙間（px）。既定は0 */
  gap?: number;
  /**
   * 下に入りきらないときに上に出し、左右を画面の中に収める。収めるときに画面の端から離す幅（px）を渡す。
   * 渡さなければ、常に真下に置き、はみ出しても動かさない。
   * popover の大きさを測るので、出した後（showPopover の後）に呼ぶ
   */
  edge?: number;
}

// 対応しないブラウザで呼ぶ。対象の真下に置く（popover は position: fixed）。対応していれば何もしない。
// 揃えと隙間を渡さなければ、対象の左端に合わせて隙間なしで置くだけなので、開く直前（beforetoggle で開くとき）に呼べる
export function placeBelowAnchor(popover: HTMLElement, anchor: HTMLElement | null, options: PlaceBelowAnchorOptions = {}): void {
  if (supportsAnchorPositioning()) return;
  const rect = anchor?.getBoundingClientRect();
  if (!rect) return;
  const { align = "start", gap = 0, edge } = options;
  const needsSize = align === "center" || edge !== undefined;
  const size = needsSize ? popover.getBoundingClientRect() : undefined;

  let left = align === "center" && size ? rect.left + rect.width / 2 - size.width / 2 : rect.left;
  let top = rect.bottom + gap;

  if (edge !== undefined && size) {
    const view = popover.ownerDocument.defaultView;
    const width = view?.innerWidth ?? Infinity;
    const height = view?.innerHeight ?? Infinity;
    // 左右は画面の中に収める。popover が画面より広いときは、左端に寄せる
    left = Math.max(Math.min(Math.max(left, edge), width - size.width - edge), edge);
    // 下に入りきらなければ、対象の上に出す
    if (top + size.height > height) top = rect.top - gap - size.height;
  }

  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
}

export interface PlaceAboveAnchorOptions {
  /** 対象との間の隙間（px）。既定は0 */
  gap?: number;
  /** 上に入りきらないときに対象の下に出すかを決めるときの、画面の端から離す幅（px）。既定は0 */
  edge?: number;
}

// 対応しないブラウザで呼ぶ。対象の真上に、対象の左端に合わせて置く（popover は position: fixed）。対応していれば何もしない。
// 上に入りきらないときは、対象の真下に出す。入力欄の上に開くパネル（ComposerPanel）に使う。
// popover の高さを測るので、出した後（showPopover の後）に呼ぶ
export function placeAboveAnchor(popover: HTMLElement, anchor: HTMLElement | null, options: PlaceAboveAnchorOptions = {}): void {
  if (supportsAnchorPositioning()) return;
  const rect = anchor?.getBoundingClientRect();
  if (!rect) return;
  const { gap = 0, edge = 0 } = options;
  const height = popover.getBoundingClientRect().height;
  let top = rect.top - gap - height;
  if (top < edge) top = rect.bottom + gap;
  popover.style.top = `${top}px`;
  popover.style.left = `${rect.left}px`;
}
