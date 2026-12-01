import { formatNumber } from "../../lib/number.js";
import { Legend } from "./Legend.js";
import { niceStep } from "./scale.js";

// ヒートマップの段。1つの量の大小を、白黒の5つの段の濃さで示すグラフ（HeatmapChart、ContributionChart）で共通に使う。
// 段の色は docs/color/data-viz.md の「ヒートマップの段」のトークン（heatmap-1〜heatmap-5）で塗る

// 段の数。トークン（heatmap-1〜heatmap-5）と同じ数にする
export const HEATMAP_STEPS = 5;

// 段ごとのセルの面と、セルに書く値の色。クラス名は組み立てず、段の順にそのまま書く（docs/color/foundation.md の COLOR-002）
export const STEP_FILL = ["fill-heatmap-1", "fill-heatmap-2", "fill-heatmap-3", "fill-heatmap-4", "fill-heatmap-5"] as const;
export const STEP_TEXT = [
  "fill-heatmap-1-foreground",
  "fill-heatmap-2-foreground",
  "fill-heatmap-3-foreground",
  "fill-heatmap-4-foreground",
  "fill-heatmap-5-foreground",
] as const;

export const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * 値の範囲を、0 から始まる5つの同じ幅の段に分けたときの、1段の幅。
 * 幅は、1、2、2.5、5 に10の累乗を掛けた区切りのよい値にし、5段で最大の値まで届くようにする
 */
export function heatmapStepSize(max: number): number {
  return max > 0 ? niceStep(max / HEATMAP_STEPS) : 1;
}

/** 値が入る段の番号（0〜4）。段は下の値を含み、上の値を含まない。最後の段だけは上の値も含む */
export function heatmapStepOf(value: number, size: number): number {
  // 小数の誤差（0.3 / 0.1 = 2.999…）で、1つ下の段に入らないようにする
  return Math.min(HEATMAP_STEPS - 1, Math.max(0, Math.floor(value / size + 1e-9)));
}

// 段の範囲の文字（「0〜50」）。単位は値の名前の側（「問い合わせの数（件）」）に書くので、ここには付けない
function stepRange(step: number, size: number): string {
  const lo = Number((step * size).toPrecision(12));
  const hi = Number(((step + 1) * size).toPrecision(12));
  return `${formatNumber(lo)}〜${formatNumber(hi)}`;
}

// 凡例とツールチップに出す、セルの見本。値のないセルは、面を塗らずに枠だけを描く
export function HeatmapSwatch({ step }: { step: number | null }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      {step === null ? (
        <rect x="1.5" y="1.5" width="13" height="13" fill="none" strokeWidth="1" className="stroke-muted-foreground" />
      ) : (
        <rect x="1" y="1" width="14" height="14" className={STEP_FILL[step]} />
      )}
    </svg>
  );
}

// 段の凡例。段の見本と値の範囲を、薄い段から順にいつも出す。値のないセルがあるときは、最後に「値なし」を足す
export function HeatmapLegend({ stepSize, hasNull }: { stepSize: number; hasNull: boolean }) {
  return (
    <Legend
      items={[
        ...Array.from({ length: HEATMAP_STEPS }, (_, step) => ({ name: stepRange(step, stepSize), swatch: <HeatmapSwatch step={step} /> })),
        ...(hasNull ? [{ name: "値なし", swatch: <HeatmapSwatch step={null} /> }] : []),
      ]}
    />
  );
}
