"use client";

import { useId } from "react";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { AXIS_FONT_SIZE, textWidth, truncate } from "../chart/scale.js";
import { BarSwatch, SERIES_FILL, safeId } from "../chart/series.js";
import { LABEL_GAP, STAGE_GAP } from "../chart/spacing.js";
import type { ChartProps } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface FunnelChartProps extends Omit<ChartProps, "series" | "valueLabel" | "categoryLabel" | "height"> {
  /** 段階の名前（「訪問」「カートに追加」「購入」）。利用者が進む順に並べる。値の大きい順に並べ替えない */
  labels: readonly string[];
  /** 段階ごとの数。labels と同じ順・同じ数で並べ、値のない段階は null にする */
  values: ReadonlyArray<number | null>;
  /** 数えるものの名前（「人数」）。値の表の列の見出しと、ツールチップに出す。省いたときは「数」 */
  valueLabel?: string;
  /** 段階の名前の列の見出し。値の表の1列目の見出しにする。省いたときは「段階」 */
  categoryLabel?: string;
}

// 前の段階から進んだ割合の列の見出し。値の表とツールチップで同じ言葉を使う
const RATE_LABEL = "前の段階から進んだ割合";

// 棒の太さ（px）。間隔ではなく形の値（docs/chart/size-and-spacing.md の「間隔」の表の外）
const BAR_HEIGHT = 24;
// 1つの段階の高さ：名前と値の行、名前と棒の間（S）、棒
const ROW_HEIGHT = AXIS_FONT_SIZE + LABEL_GAP + BAR_HEIGHT;

// 前の段階から進んだ割合（%）。小数第1位までにする。前の段階か、この段階の値がない（null）か、前の段階が0のときは null
function stageRate(values: ReadonlyArray<number | null>, index: number): number | null {
  if (index === 0) return null;
  const current = values[index];
  const previous = values[index - 1];
  if (typeof current !== "number" || !Number.isFinite(current)) return null;
  if (typeof previous !== "number" || !Number.isFinite(previous) || previous <= 0) return null;
  return Math.round((current / previous) * 1000) / 10;
}

// 値の表の割合の列に書く文字。最初の段階には前の段階がないので「—」、割合を出せない段階は「値なし」にする
function rateCell(values: ReadonlyArray<number | null>, index: number): string {
  return index === 0 ? "—" : formatValue(stageRate(values, index), "%");
}

// 段階ごとの数と、前の段階から進んだ割合を見せる。台形ではなく、横の棒を段階の順に上から並べ、数と割合を文字で添える（docs/chart/drawing.md の CHART-016）。
// 棒の長さは、いちばん大きい段階の数を幅いっぱいにした割合にし、左端を0にそろえる（CHART-003）。
// 系列は1つなので、白黒（chart-1）で塗り、凡例は出さない。値の軸の目盛りは置かず、数は棒の上に文字で書く
export function FunnelChart({ labels, values, valueLabel = "数", categoryLabel = "段階", ...props }: FunnelChartProps) {
  const id = safeId(useId());
  const series = [{ name: valueLabel, values }];
  // 図の高さは、段階の数で決める（段階どうしの間は M）
  const height = labels.length > 0 ? labels.length * ROW_HEIGHT + (labels.length - 1) * STAGE_GAP : undefined;
  return (
    <ChartFrame
      {...props}
      component="FunnelChart"
      labels={labels}
      series={series}
      valueLabel={valueLabel}
      categoryLabel={categoryLabel}
      height={height}
      valueAxis={false}
      extraColumns={[{ name: RATE_LABEL, cells: labels.map((_, i) => rateCell(values, i)) }]}
      swatch={i => <BarSwatch id={`${id}-legend-${i}`} index={i} />}
    >
      {size => <FunnelPlot labels={labels} values={values} valueLabel={valueLabel} unit={props.unit} {...size} />}
    </ChartFrame>
  );
}

interface FunnelPlotProps {
  labels: readonly string[];
  values: ReadonlyArray<number | null>;
  valueLabel: string;
  unit?: string;
  width: number;
  height: number;
}

function FunnelPlot({ labels, values, valueLabel, unit, width, height }: FunnelPlotProps) {
  const plot = { left: 0, top: 0, width, height };
  const hover = useChartHover(plot, labels.length, "y");
  const numbers = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const max = Math.max(0, ...numbers);
  const valueTexts = labels.map((_, i) => formatValue(values[i] ?? null, unit));
  const rateTexts = labels.map((_, i) => {
    const rate = stageRate(values, i);
    return rate === null ? "" : `前の段階の${formatValue(rate, "%")}`;
  });
  // 値は右端にそろえ、割合は値の列の左に M あけて右端をそろえる。名前は、割合の列（なければ値の列）の左に M あけた所までに収める
  const valueColumn = Math.max(...valueTexts.map(t => textWidth(t)));
  const rateColumn = Math.max(0, ...rateTexts.map(t => textWidth(t)));
  const rateRight = width - valueColumn - STAGE_GAP;
  const nameRoom = Math.max(0, (rateColumn > 0 ? rateRight - rateColumn : width - valueColumn) - STAGE_GAP);
  const band = height / Math.max(labels.length, 1);
  const active = hover.index;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {/* マウスを乗せている段階の帯を、控えめな面で示す */}
        {active !== null && <rect x={0} y={band * active} width={width} height={band} className="fill-muted" />}
        {labels.map((label, i) => {
          const top = i * (ROW_HEIGHT + STAGE_GAP);
          const value = values[i];
          const length = typeof value === "number" && Number.isFinite(value) && value > 0 && max > 0 ? Math.max(1, (value / max) * width) : 0;
          return (
            <g key={i}>
              <text x={0} y={top} dominantBaseline="hanging" className="fill-muted-foreground text-xs">
                {truncate(label, nameRoom)}
              </text>
              {rateTexts[i] && (
                <text x={rateRight} y={top} textAnchor="end" dominantBaseline="hanging" className="fill-muted-foreground text-xs tabular-nums">
                  {rateTexts[i]}
                </text>
              )}
              <text x={width} y={top} textAnchor="end" dominantBaseline="hanging" className="fill-foreground text-xs tabular-nums">
                {valueTexts[i]}
              </text>
              {length > 0 && (
                <rect x={0} y={top + AXIS_FONT_SIZE + LABEL_GAP} width={length} height={BAR_HEIGHT} className={SERIES_FILL[0]} />
              )}
            </g>
          );
        })}
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={0} y={0} width={width} height={height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={labels[active] ?? ""}
            rows={[
              { name: valueLabel, value: valueTexts[active] ?? "" },
              ...(active > 0 ? [{ name: RATE_LABEL, value: rateCell(values, active) }] : []),
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
