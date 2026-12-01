"use client";

import { useCallback, useState, type PointerEvent, type ReactNode } from "react";
import type { PlotArea } from "./Axis.js";

export interface ChartHover {
  /** マウスを乗せている項目の番号。乗せていなければ null */
  index: number | null;
  /** ツールチップを出す位置（画面の座標） */
  position: { x: number; y: number } | null;
  /** 描く範囲に重ねる、透明な受け皿の rect に渡す */
  handlers: {
    onPointerMove: (e: PointerEvent<SVGRectElement>) => void;
    onPointerLeave: (e: PointerEvent<SVGRectElement>) => void;
  };
  dismiss: () => void;
}

// マウスの位置から、乗せている項目を決める。項目の帯（描く範囲を項目の数で等分した幅）の中なら、その項目にする。
// axis は項目を並べる向き。省いたときは横（"x"）にし、マウスの横の位置で決める。段階を縦に並べるファネルは "y" にし、縦の位置で決める。
// タッチでは出さない（Tooltip とそろえる）。タッチの画面では、値の表で値を読む
export function useChartHover(plot: PlotArea, count: number, axis: "x" | "y" = "x"): ChartHover {
  const [state, setState] = useState<{ index: number; position: { x: number; y: number } } | null>(null);
  const dismiss = useCallback(() => setState(null), []);

  function onPointerMove(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch" || count === 0) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const offset = axis === "x" ? e.clientX - box.left - plot.left : e.clientY - box.top - plot.top;
    const band = (axis === "x" ? plot.width : plot.height) / count;
    const index = Math.min(count - 1, Math.max(0, Math.floor(offset / band)));
    setState({ index, position: { x: e.clientX, y: e.clientY } });
  }

  function onPointerLeave(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") return;
    setState(null);
  }

  return { index: state?.index ?? null, position: state?.position ?? null, handlers: { onPointerMove, onPointerLeave }, dismiss };
}

export interface TooltipRow {
  name: string;
  /** 系列の見本。系列が1つで、凡例を出さないグラフ（FunnelChart）は省く */
  swatch?: ReactNode;
  value: string;
}

// ツールチップの中身：項目の名前（切り詰めない全文）と、系列ごとの見本、名前、値。
// 見本と名前は S で1つにまとめ、値とは M で離す。名前と行どうしは XS（docs/chart.md の「間隔」）
export function ChartTooltipContent({ label, rows }: { label: string; rows: readonly TooltipRow[] }) {
  return (
    <div className="space-y-1">
      <p className="font-medium">{label}</p>
      <ul className="space-y-1">
        {rows.map((row, i) => (
          <li key={i} className="flex items-center gap-4">
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {row.swatch}
              <span className="min-w-0 text-trim">{row.name}</span>
            </span>
            <span className="whitespace-nowrap text-trim tabular-nums">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
