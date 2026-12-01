"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type { PlotArea } from "./Axis.js";

export interface ChartHover {
  /** マウスを乗せている（タッチの画面では、押した）項目の番号。なければ null */
  index: number | null;
  /** マウスを乗せている（タッチの画面では、押した）行の番号（rows を渡したときだけ。ヒートマップの系列）。渡さなければ null */
  row: number | null;
  /** ツールチップを出す位置（画面の座標） */
  position: { x: number; y: number } | null;
  /** 描く範囲に重ねる、透明な受け皿の rect に渡す */
  handlers: {
    onPointerMove: (e: PointerEvent<SVGRectElement>) => void;
    onPointerLeave: (e: PointerEvent<SVGRectElement>) => void;
    onPointerDown: (e: PointerEvent<SVGRectElement>) => void;
    onPointerUp: (e: PointerEvent<SVGRectElement>) => void;
    onPointerCancel: (e: PointerEvent<SVGRectElement>) => void;
  };
  dismiss: () => void;
}

interface HoverState {
  index: number;
  row: number | null;
  position: { x: number; y: number };
  /** タッチで押して出したか。タッチで出したものは、ほかの所を押すまで出しておく */
  touch: boolean;
}

// 項目を決める。マウスの位置が、項目の帯（描く範囲を項目の数で等分した幅）の中なら、その項目にする。
// rows を渡したときは、縦の位置からも、描く範囲を rows で等分した行のどれに乗せているかを決める（ヒートマップのセル）。
// axis は項目を並べる向き。省いたときは横（"x"）にし、マウスの横の位置で決める。段階を縦に並べるファネルは "y" にし、縦の位置で決める。
// マウスでは、乗せたら出し、離したら消す。タッチの画面では、項目を押したら（指を離したら）同じツールチップを出し、
// ほかの所を押したら消す。押したまま画面を動かしたとき（pointercancel）は出さない（docs/chart.md の「ツールチップ」）
export function useChartHover(plot: PlotArea, count: number, axis: "x" | "y" = "x", rows?: number): ChartHover {
  const [state, setState] = useState<HoverState | null>(null);
  const dismiss = useCallback(() => setState(null), []);
  const target = useRef<SVGRectElement | null>(null);
  const touching = useRef(false);

  function pick(e: PointerEvent<SVGRectElement>, touch: boolean) {
    if (count === 0) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    target.current = e.currentTarget;
    const box = svg.getBoundingClientRect();
    const offset = axis === "x" ? e.clientX - box.left - plot.left : e.clientY - box.top - plot.top;
    const band = (axis === "x" ? plot.width : plot.height) / count;
    const index = Math.min(count - 1, Math.max(0, Math.floor(offset / band)));
    let row: number | null = null;
    if (rows !== undefined) {
      if (rows === 0) return;
      row = Math.min(rows - 1, Math.max(0, Math.floor((e.clientY - box.top - plot.top) / (plot.height / rows))));
    }
    setState({ index, row, position: { x: e.clientX, y: e.clientY }, touch });
  }

  function onPointerMove(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") return;
    pick(e, false);
  }

  function onPointerLeave(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") return;
    setState(null);
  }

  function onPointerDown(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") touching.current = true;
  }

  function onPointerUp(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType !== "touch" || !touching.current) return;
    touching.current = false;
    pick(e, true);
  }

  function onPointerCancel(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType !== "touch") return;
    touching.current = false;
    setState(null);
  }

  // タッチで出している間は、受け皿の外を押したら消す
  const touchOpen = state?.touch ?? false;
  useEffect(() => {
    if (!touchOpen) return;
    const doc = target.current?.ownerDocument;
    if (!doc) return;
    function handlePointerDown(e: globalThis.PointerEvent) {
      if (e.target instanceof Node && target.current?.contains(e.target)) return;
      setState(null);
    }
    doc.addEventListener("pointerdown", handlePointerDown, true);
    return () => doc.removeEventListener("pointerdown", handlePointerDown, true);
  }, [touchOpen]);

  return {
    index: state?.index ?? null,
    row: state?.row ?? null,
    position: state?.position ?? null,
    handlers: { onPointerMove, onPointerLeave, onPointerDown, onPointerUp, onPointerCancel },
    dismiss,
  };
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
