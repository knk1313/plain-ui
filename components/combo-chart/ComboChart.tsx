"use client";

import { useId } from "react";
import { CategoryAxis, RightValueAxis, ValueAxis, layoutDualPlot, layoutPlot, type ValueScale } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { axisTitle, formatValue } from "../chart/format.js";
import { valueRange } from "../chart/scale.js";
import { BarSwatch, LineSwatch, SERIES_DASH, SERIES_STROKE, SeriesMarker, SeriesPattern, barPaint, safeId, seriesIndex } from "../chart/series.js";
import { BAR_GAP, groupGap } from "../chart/spacing.js";
import type { ChartProps, ChartSeries } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface ComboChartProps extends Omit<ChartProps, "series"> {
  /** 棒で描く系列。左の値の軸で読む */
  bars: readonly ChartSeries[];
  /** 折れ線で描く系列。棒の上に重ねて描く。棒と折れ線を合わせて5つまで */
  lines: readonly ChartSeries[];
  /** 棒の値の単位。lineUnit を省いたときは、折れ線の値の単位にもなる */
  unit?: string;
  /** 折れ線の値の単位。棒と単位が違うときだけ渡す。unit と違えば、折れ線を右の値の軸で読む */
  lineUnit?: string;
}

// 棒の太さの上限（px）。BarChart とそろえる
const BAR_MAX = 40;
// 項目の帯がこれより広ければ、折れ線のすべての点に印を描く。LineChart とそろえる
const MARKER_MIN_BAND = 16;

// 量（棒）と、それに関わる別の値の推移（折れ線）を、1つの図に重ねて見せる。
// 単位が同じなら値の軸を1つにし、単位が違うときだけ、折れ線の値の軸を右に置く（#67 の決まったこと）。
// 系列は、棒を先、折れ線を後の順に並べ、その順で色と描き分けを使う（docs/chart/color.md の CHART-002）
export function ComboChart({ bars, lines, unit, lineUnit, valueLabel, ...rest }: ComboChartProps) {
  const id = safeId(useId());
  const series = [...bars, ...lines];
  const dual = lineUnit !== undefined && lineUnit !== unit;
  const unitOf = (i: number) => (i < bars.length ? unit : (lineUnit ?? unit));
  // 左右に軸を置くときは、どの系列をどちらの軸で読むかが分かるように、軸の名前を系列の名前と単位で書く
  const axisTitles = dual
    ? { left: axisTitle(names(bars), unit) ?? "", right: axisTitle(names(lines), lineUnit) ?? "" }
    : undefined;
  return (
    <ChartFrame
      {...rest}
      series={series}
      unit={unit}
      valueLabel={valueLabel}
      component="ComboChart"
      seriesUnit={unitOf}
      axisTitles={axisTitles}
      swatch={i => (i < bars.length ? <BarSwatch id={`${id}-legend-${i}`} index={i} /> : <LineSwatch index={i} />)}
    >
      {size => <ComboPlot labels={rest.labels} id={id} bars={bars} lines={lines} dual={dual} unitOf={unitOf} {...size} />}
    </ChartFrame>
  );
}

function names(series: readonly ChartSeries[]): string {
  return series.map(s => s.name).join("、");
}

interface ComboPlotProps {
  id: string;
  labels: readonly string[];
  bars: readonly ChartSeries[];
  lines: readonly ChartSeries[];
  dual: boolean;
  unitOf: (index: number) => string | undefined;
  width: number;
  height: number;
}

const isValue = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

// 折れ線の d。値のない項目で線を切る（LineChart と同じ）
function linePath(values: ChartSeries["values"], x: (i: number) => number, scale: ValueScale): string {
  let d = "";
  let drawing = false;
  values.forEach((value, i) => {
    if (!isValue(value)) {
      drawing = false;
      return;
    }
    d += `${drawing ? "L" : "M"}${x(i)} ${scale.y(value)}`;
    drawing = true;
  });
  return d;
}

function ComboPlot({ id, labels, bars, lines, dual, unitOf, width, height }: ComboPlotProps) {
  const layout = dual
    ? layoutDualPlot(valueRange(bars), valueRange(lines), width, height)
    : { ...layoutPlot(valueRange([...bars, ...lines]), width, height), rightScale: undefined };
  const { plot, scale } = layout;
  const lineScale = layout.rightScale ?? scale;
  const hover = useChartHover(plot, labels.length);
  const band = plot.width / Math.max(labels.length, 1);
  const x = (i: number) => plot.left + band * (i + 0.5);
  // 棒の太さと間は BarChart と同じ決め方にする：項目の中の棒どうしは XS、群どうしは帯に合わせた L、M、S（docs/chart/size-and-spacing.md の「間隔」）
  const count = Math.max(bars.length, 1);
  const barWidth = Math.max(1, Math.min(BAR_MAX, (band - groupGap(band) - BAR_GAP * (count - 1)) / count));
  const groupWidth = barWidth * count + BAR_GAP * (count - 1);
  const zero = scale.y(0);
  const patternId = (i: number) => `${id}-bar-${i}`;
  const active = hover.index;
  const allMarkers = band >= MARKER_MIN_BAND;
  const series = [...bars, ...lines];

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        <defs>
          {bars.map((_, i) => <SeriesPattern key={i} id={patternId(i)} index={i} />)}
        </defs>
        {/* マウスを乗せている項目の帯を、控えめな面で示す（棒グラフと同じ） */}
        {active !== null && <rect x={plot.left + band * active} y={plot.top} width={band} height={plot.height} className="fill-muted" />}
        <ValueAxis plot={plot} scale={scale} />
        {layout.rightScale && <RightValueAxis plot={plot} scale={layout.rightScale} />}
        {labels.map((_, row) => {
          const start = x(row) - groupWidth / 2;
          return bars.map((s, i) => {
            const value = s.values[row];
            if (!isValue(value) || value === 0) return null;
            const y = scale.y(value);
            const paint = barPaint(patternId(i), i);
            return (
              <rect
                key={`${row}-${i}`}
                x={start + i * (barWidth + BAR_GAP)}
                y={Math.min(y, zero)}
                width={barWidth}
                height={Math.abs(zero - y)}
                fill={paint.fill}
                strokeWidth={paint.fill ? 1.5 : undefined}
                className={paint.className}
              />
            );
          });
        })}
        {/* 折れ線は、棒に隠れないように棒の後に描く */}
        {lines.map((s, j) => {
          const i = bars.length + j;
          return (
            <g key={i}>
              <path
                d={linePath(s.values, x, lineScale)}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={SERIES_DASH[seriesIndex(i)]}
                className={SERIES_STROKE[seriesIndex(i)]}
              />
              {s.values.map((value, row) =>
                isValue(value) && (allMarkers || row === active) ? (
                  <SeriesMarker key={row} index={i} x={x(row)} y={lineScale.y(value)} size={row === active ? 10 : 8} />
                ) : null,
              )}
            </g>
          );
        })}
        <CategoryAxis plot={plot} labels={labels} />
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={labels[active] ?? ""}
            rows={series.map((s, i) => ({
              name: s.name,
              swatch: i < bars.length ? <BarSwatch id={`${id}-tip-${i}`} index={i} /> : <LineSwatch index={i} />,
              value: formatValue(s.values[active] ?? null, unitOf(i)),
            }))}
          />
        )}
      </ChartTooltip>
    </>
  );
}
