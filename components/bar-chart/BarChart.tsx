"use client";

import { useEffect, useId } from "react";
import { CategoryAxis, ValueAxis, layoutPlot } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { valueRange } from "../chart/scale.js";
import { BarSwatch, SeriesPattern, barPaint, emphasisIndex, isDeemphasized, safeId } from "../chart/series.js";
import { BAR_GAP, groupGap } from "../chart/spacing.js";
import type { ChartProps } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface BarChartProps extends ChartProps {
  /**
   * 強調したい系列の名前（series の name と一致させる）。指定すると、その系列だけ通常の色で描き、
   * ほかの系列はグレー（muted-foreground）にする。凡例・ツールチップ・値の表は、系列の数によらず全系列分出す
   */
  emphasis?: string;
  /**
   * 基準値（baseline）からの発散で描くか。省いたときは false（いつもどおり0から積む棒）。
   * true にすると、系列を1つとして扱い、baseline より大きい値を chart-2（ブルー）、小さい値を chart-3（オレンジ）で塗り分け、
   * 棒を baseline から伸ばす。系列が2つ以上のときは、1つ目の系列だけを発散で描き、残りはいつもどおり描く。
   * Likertスケールのアンケート結果（賛成/反対）のような、基準に対する正負を見せたいときに使う
   */
  diverging?: boolean;
  /** diverging が true のときの基準値。省いたときは0 */
  baseline?: number;
}

export function BarChart(props: BarChartProps) {
  const id = safeId(useId());
  useDivergingWarning(props.diverging, props.series.length);
  return (
    <ChartFrame {...props} component="BarChart" swatch={i => <BarSwatch id={`${id}-legend-${i}`} index={i} />}>
      {size => <BarPlot {...props} id={id} {...size} />}
    </ChartFrame>
  );
}

function useDivergingWarning(diverging: boolean | undefined, count: number) {
  const tooMany = (diverging ?? false) && count > 1;
  useEffect(() => {
    if (tooMany) console.warn("BarChart: diverging は、系列が1つのグラフで使う。2つ以上の系列は、1つ目だけを発散で描く");
  }, [tooMany]);
}

// 棒の太さの上限（px）。上限に達したら、残りの幅は群どうしの間に回す
const BAR_MAX = 40;

function BarPlot({ id, labels, series, unit, emphasis, diverging = false, baseline = 0, width, height }: BarChartProps & { id: string; width: number; height: number }) {
  const baseRange = valueRange(series);
  const range: [number, number] = diverging ? [Math.min(baseRange[0], baseline), Math.max(baseRange[1], baseline)] : baseRange;
  const { plot, scale } = layoutPlot(range, width, height);
  const hover = useChartHover(plot, labels.length);
  const band = plot.width / Math.max(labels.length, 1);
  const count = Math.max(series.length, 1);
  // 項目の中の棒どうしは XS、群どうしは帯の幅に合わせた L、M、S をあける（docs/chart/size-and-spacing.md の「間隔」）。
  // 棒の太さは、帯から群どうしの間を引いた幅を系列の数で分け、棒どうしの間を引いた幅。1px より細くしない
  const barWidth = Math.max(1, Math.min(BAR_MAX, (band - groupGap(band) - BAR_GAP * (count - 1)) / count));
  const groupWidth = barWidth * count + BAR_GAP * (count - 1);
  const zero = scale.y(0);
  const base = scale.y(baseline);
  const patternId = (i: number) => `${id}-bar-${i}`;
  const active = hover.index;
  const emphasized = emphasisIndex(series, emphasis);
  const edgeValue = (i: number) => (diverging && i === 0 ? baseline : 0);
  const edgeY = (i: number) => (diverging && i === 0 ? base : zero);

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        <defs>
          {series.map((_, i) => <SeriesPattern key={i} id={patternId(i)} index={i} />)}
        </defs>
        {/* マウスを乗せている項目の帯を、控えめな面で示す */}
        {active !== null && (
          <rect x={plot.left + band * active} y={plot.top} width={band} height={plot.height} className="fill-muted" />
        )}
        <ValueAxis plot={plot} scale={scale} />
        {diverging && baseline !== 0 && (
          <line x1={plot.left} x2={plot.left + plot.width} y1={base} y2={base} strokeWidth="1.5" strokeDasharray="4 2" className="stroke-muted-foreground" />
        )}
        {labels.map((_, row) => {
          const start = plot.left + band * row + (band - groupWidth) / 2;
          return series.map((s, i) => {
            const value = s.values[row];
            if (typeof value !== "number" || !Number.isFinite(value) || value === edgeValue(i)) return null;
            const y = scale.y(value);
            const paint =
              diverging && i === 0 ? barPaint(patternId(i), value >= baseline ? 1 : 2) : barPaint(patternId(i), i, isDeemphasized(i, emphasized));
            const edge = edgeY(i);
            return (
              <rect
                key={`${row}-${i}`}
                x={start + i * (barWidth + BAR_GAP)}
                y={Math.min(y, edge)}
                width={barWidth}
                height={Math.abs(edge - y)}
                fill={paint.fill}
                strokeWidth={paint.fill ? 1.5 : undefined}
                className={paint.className}
              />
            );
          });
        })}
        <CategoryAxis plot={plot} labels={labels} />
        {/* マウスの位置と、タッチで押した位置を受け取る、透明な受け皿 */}
        <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={labels[active] ?? ""}
            rows={series.map((s, i) => ({
              name: s.name,
              swatch: <BarSwatch id={`${id}-tip-${i}`} index={i} />,
              value: formatValue(s.values[active] ?? null, unit),
            }))}
          />
        )}
      </ChartTooltip>
    </>
  );
}
