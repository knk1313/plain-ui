"use client";

import { useEffect } from "react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";
import { CategoryAxis, type PlotArea } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { Legend } from "../chart/Legend.js";
import { AXIS_FONT_SIZE, LABEL_MAX, niceStep, textWidth, truncate, valueRange } from "../chart/scale.js";
import { CELL_GAP, LABEL_GAP } from "../chart/spacing.js";
import type { ChartProps, ChartSeries } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface HeatmapChartProps extends Omit<ChartProps, "categoryLabel"> {
  /** 横の軸に並べる列の名前（「9時」「12時」など） */
  labels: readonly string[];
  /** 行。name を縦の軸に並べ、values を labels と同じ順・同じ数で並べる。値のないセルは null にする。行の数に上限はない */
  series: readonly ChartSeries[];
  /** 縦の軸の名前（「曜日」）。値の表の1列目の見出しにする。省いたときは「項目」 */
  seriesLabel?: string;
}

// 段の数。docs/color/data-viz.md の「ヒートマップの段」のトークン（heatmap-1〜heatmap-5）と同じ数にする
const HEATMAP_STEPS = 5;

// 段ごとのセルの面と、セルに書く値の色。クラス名は組み立てず、段の順にそのまま書く（docs/color/foundation.md の COLOR-002）
const STEP_FILL = ["fill-heatmap-1", "fill-heatmap-2", "fill-heatmap-3", "fill-heatmap-4", "fill-heatmap-5"] as const;
const STEP_TEXT = [
  "fill-heatmap-1-foreground",
  "fill-heatmap-2-foreground",
  "fill-heatmap-3-foreground",
  "fill-heatmap-4-foreground",
  "fill-heatmap-5-foreground",
] as const;

const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/**
 * 値の範囲を、0 から始まる5つの同じ幅の段に分けたときの、1段の幅。
 * 幅は、1、2、2.5、5 に10の累乗を掛けた区切りのよい値にし、5段で最大の値まで届くようにする
 */
function heatmapStepSize(max: number): number {
  return max > 0 ? niceStep(max / HEATMAP_STEPS) : 1;
}

/** 値が入る段の番号（0〜4）。段は下の値を含み、上の値を含まない。最後の段だけは上の値も含む */
function heatmapStepOf(value: number, size: number): number {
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
function HeatmapSwatch({ step }: { step: number | null }) {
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

// 正と負のある値は、薄い〜濃いの1方向の段では読み違えるので、開発時に知らせる（docs/chart/drawing.md の CHART-021）
function useNegativeWarning(series: readonly ChartSeries[]) {
  const negative = series.some(s => s.values.some(v => isValue(v) && v < 0));
  useEffect(() => {
    if (negative) console.warn("HeatmapChart: 負の値は描けない。増減のように正と負のある値は、棒グラフか表で示す（docs/chart/drawing.md の CHART-021）");
  }, [negative]);
}

// 2つの軸の組み合わせ（行と列）ごとの量を、セルの濃さで示す。
// 色の濃さだけで読ませず、セルに値を書き、凡例に段と値の範囲を出し、値の表とツールチップでも同じ値を読めるようにする
export function HeatmapChart({ seriesLabel, ...props }: HeatmapChartProps) {
  useNegativeWarning(props.series);
  const size = heatmapStepSize(Math.max(0, valueRange(props.series)[1]));
  const hasNull = props.series.some(s => props.labels.some((_, i) => !isValue(s.values[i])));
  const legend = (
    <Legend
      items={[
        ...Array.from({ length: HEATMAP_STEPS }, (_, step) => ({ name: stepRange(step, size), swatch: <HeatmapSwatch step={step} /> })),
        ...(hasNull ? [{ name: "値なし", swatch: <HeatmapSwatch step={null} /> }] : []),
      ]}
    />
  );
  return (
    <ChartFrame
      {...props}
      component="HeatmapChart"
      categoryLabel={seriesLabel}
      swatch={() => null}
      legend={legend}
      maxSeries={Infinity}
      seriesAsRows
    >
      {box => <HeatmapPlot {...props} stepSize={size} {...box} />}
    </ChartFrame>
  );
}

// 描く領域の下：列の名前と描く領域の間（S）と、名前の文字の高さ（docs/chart/size-and-spacing.md の「間隔」）
const X_AXIS_HEIGHT = LABEL_GAP + AXIS_FONT_SIZE;

function HeatmapPlot({
  labels,
  series,
  unit,
  stepSize,
  width,
  height,
}: Omit<HeatmapChartProps, "label" | "description"> & { stepSize: number; width: number; height: number }) {
  const cols = Math.max(labels.length, 1);
  const rows = Math.max(series.length, 1);
  // 行の名前の幅は、いちばん長い名前に合わせ、上限（96px）を超える名前は「…」で切り詰める
  const rowLabelWidth = Math.ceil(Math.min(LABEL_MAX, Math.max(0, ...series.map(s => textWidth(s.name)))));
  const left = rowLabelWidth + LABEL_GAP;
  const plot: PlotArea = { left, top: 0, width: Math.max(width - left, 1), height: Math.max(height - X_AXIS_HEIGHT, 1) };
  // セルどうしの間は XS（CELL_GAP）。描く領域の端には間をあけず、端のセルを領域の端にそろえる
  const cellWidth = Math.max(1, (plot.width - CELL_GAP * (cols - 1)) / cols);
  const cellHeight = Math.max(1, (plot.height - CELL_GAP * (rows - 1)) / rows);
  const cellX = (col: number) => plot.left + col * (cellWidth + CELL_GAP);
  const cellY = (row: number) => plot.top + row * (cellHeight + CELL_GAP);
  // セルを、隣との間の半分ずつ外へ広げた帯。列の名前とマウスの位置の判定は、この帯で等分する（帯の中央がセルの中央になる）
  const bands: PlotArea = { left: plot.left - CELL_GAP / 2, top: plot.top - CELL_GAP / 2, width: plot.width + CELL_GAP, height: plot.height + CELL_GAP };
  const hover = useChartHover(bands, labels.length, "x", series.length);

  // セルの値は、いちばん長い値がセルの端から XS 以上離れて収まるときだけ、すべてのセルに書く。
  // 一部のセルだけに書くと、書いていないセルの値が読めないように見えるので、書くか書かないかはグラフで1つにする
  const longest = Math.max(0, ...series.flatMap(s => s.values.filter(isValue).map(v => textWidth(formatNumber(v)))));
  const showValues = longest + CELL_GAP * 2 <= cellWidth && AXIS_FONT_SIZE + CELL_GAP * 2 <= cellHeight;

  // 行の名前は、上下の名前どうしが S 以上離れるように間引く
  const rowStep = Math.max(1, Math.ceil((AXIS_FONT_SIZE + LABEL_GAP) / (cellHeight + CELL_GAP)));
  const activeCol = hover.index;
  const activeRow = hover.row;
  const activeValue = activeCol !== null && activeRow !== null ? series[activeRow]?.values[activeCol] : undefined;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {series.map((s, row) => {
          const y = cellY(row);
          return (
            <g key={row}>
              {row % rowStep === 0 && (
                <text
                  x={plot.left - LABEL_GAP}
                  y={y + cellHeight / 2}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-muted-foreground text-xs"
                >
                  {truncate(s.name, rowLabelWidth)}
                </text>
              )}
              {labels.map((_, col) => {
                const x = cellX(col);
                const value = s.values[col];
                // 値のないセルは塗らずに、枠だけを描く（凡例の「値なし」の見本と同じ形）。0 のセルは1段目で塗り、値なしと混ぜない
                if (!isValue(value)) {
                  return (
                    <rect key={col} x={x + 0.5} y={y + 0.5} width={cellWidth - 1} height={cellHeight - 1} fill="none" strokeWidth="1" className="stroke-muted-foreground" />
                  );
                }
                const step = heatmapStepOf(value, stepSize);
                return (
                  <g key={col}>
                    <rect x={x} y={y} width={cellWidth} height={cellHeight} className={STEP_FILL[step]} />
                    {showValues && (
                      <text
                        x={x + cellWidth / 2}
                        y={y + cellHeight / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className={cn("text-xs tabular-nums", STEP_TEXT[step])}
                      >
                        {formatNumber(value)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        {/* マウスを乗せているセルを、外側の線で示す。線はセルの間（XS）に描き、セルの面と値に重ねない */}
        {activeCol !== null && activeRow !== null && (
          <rect
            x={cellX(activeCol) - 1}
            y={cellY(activeRow) - 1}
            width={cellWidth + 2}
            height={cellHeight + 2}
            fill="none"
            strokeWidth="2"
            className="stroke-foreground"
          />
        )}
        <CategoryAxis plot={{ ...bands, height: plot.height + CELL_GAP / 2 }} labels={labels} />
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {activeCol !== null && activeRow !== null && (
          <ChartTooltipContent
            label={labels[activeCol] ?? ""}
            rows={[
              {
                name: series[activeRow]?.name ?? "",
                swatch: <HeatmapSwatch step={isValue(activeValue) ? heatmapStepOf(activeValue, stepSize) : null} />,
                value: formatValue(activeValue ?? null, unit),
              },
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
