"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { TOOLTIP_EDGE as EDGE, TOOLTIP_OFFSET as OFFSET } from "./spacing.js";

export interface ChartTooltipProps {
  /** 出す位置（画面の座標。マウスの位置）。null のときは消す */
  position: { x: number; y: number } | null;
  /** Esc キーで消したときに呼ぶ */
  onDismiss: () => void;
  children: ReactNode;
}

// グラフの値を出すツールチップ。見た目は Tooltip（#59）とそろえ、popover="manual" で最前面の層に出す（z- は付けない）。
// マウスで項目の上に乗せている間、待たずに出す。値を目で追いながら見比べるためである。
// タッチの画面では、項目を押したら出し、ほかの所を押したら消す（押し分けは useChartHover が受け持つ）。
// キーボードと読み上げでは、値の表で同じ値を読めるので、ツールチップは出さない（docs/chart/reading.md の「ツールチップ」）
export function ChartTooltip({ position, onDismiss, children }: ChartTooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef(false);
  const open = position !== null;

  // 出し入れと、マウス（タッチでは押した位置）に合わせた置き場所。右下に出し、画面に入らなければ左や上に出す
  useLayoutEffect(() => {
    const tip = ref.current;
    if (!tip) return;
    if (!position) {
      if (shown.current) tip.hidePopover();
      shown.current = false;
      return;
    }
    if (!shown.current) tip.showPopover();
    shown.current = true;
    const size = tip.getBoundingClientRect();
    const view = tip.ownerDocument.defaultView;
    const width = view?.innerWidth ?? Infinity;
    const height = view?.innerHeight ?? Infinity;
    const left = position.x + OFFSET + size.width + EDGE > width ? position.x - OFFSET - size.width : position.x + OFFSET;
    const top = position.y + OFFSET + size.height + EDGE > height ? position.y - OFFSET - size.height : position.y + OFFSET;
    tip.style.left = `${Math.max(left, EDGE)}px`;
    tip.style.top = `${Math.max(top, EDGE)}px`;
  }, [position]);

  // 出ている間は、Esc キーで消せるようにする（WCAG 1.4.13）
  useEffect(() => {
    if (!open) return;
    const doc = ref.current?.ownerDocument;
    if (!doc) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      onDismiss();
    }
    doc.addEventListener("keydown", handleKeyDown, true);
    return () => doc.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onDismiss]);

  return (
    <div
      ref={ref}
      popover="manual"
      // 値の表と同じ値なので、読み上げには出さない
      aria-hidden="true"
      // Tooltip と同じ面、枠、角の丸み、影。マウスの下に重なっても項目の上の判定を妨げないように、マウスの操作を通す。
      // 内側は、行どうしの間（XS）より広い S にする。1行の Tooltip（px-2 py-1）と違い、行が並ぶため（docs/chart/size-and-spacing.md の「間隔」）
      className="pointer-events-none fixed inset-auto m-0 max-w-xs rounded-sm border bg-popover p-2 text-sm text-popover-foreground shadow-md"
    >
      {children}
    </div>
  );
}
