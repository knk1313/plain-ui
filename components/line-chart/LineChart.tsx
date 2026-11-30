"use client";

import { CategoryAxis, ValueAxis, layoutPlot, type PlotArea, type ValueScale } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { valueRange } from "../chart/scale.js";
import { LineSwatch, SERIES_DASH, SERIES_STROKE, SeriesMarker, seriesIndex } from "../chart/series.js";
import type { ChartProps, ChartSeries } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export type LineChartProps = ChartProps;

// 時間に沿った推移を、折れ線で示す。系列は、色に加えて線の種類と印の形で描き分ける（docs/chart.md の CHART-002）。
// 値のない項目（null）では線を切り、前後をつながない
export function LineChart(props: LineChartProps) {
  return (
    <ChartFrame {...props} component="LineChart" swatch={i => <LineSwatch index={i} />}>
      {size => <LinePlot {...props} {...size} />}
    </ChartFrame>
  );
}

// 項目の帯がこれより広ければ、すべての点に印を描く。狭ければ、マウスを乗せた項目の点にだけ描く
const MARKER_MIN_BAND = 16;

// 系列の折れ線の d。値のない項目で線を切る
function linePath(values: ChartSeries["values"], x: (i: number) => number, scale: ValueScale): string {
  let d = "";
  let drawing = false;
  values.forEach((value, i) => {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      drawing = false;
      return;
    }
    d += `${drawing ? "L" : "M"}${x(i)} ${scale.y(value)}`;
    drawing = true;
  });
  return d;
}

function points(values: ChartSeries["values"], x: (i: number) => number, scale: ValueScale) {
  return values.flatMap((value, i) => (typeof value === "number" && Number.isFinite(value) ? [{ i, x: x(i), y: scale.y(value) }] : []));
}

function LinePlot({ labels, series, unit, width, height }: LineChartProps & { width: number; height: number }) {
  const { plot, scale } = layoutPlot(valueRange(series), width, height);
  const hover = useChartHover(plot, labels.length);
  const band = plot.width / Math.max(labels.length, 1);
  const x = (i: number) => plot.left + band * (i + 0.5);
  const active = hover.index;
  const allMarkers = band >= MARKER_MIN_BAND;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        <ValueAxis plot={plot} scale={scale} />
        {/* マウスを乗せている項目の位置に、縦の線を引く */}
        {active !== null && <Guide plot={plot} x={x(active)} />}
        {series.map((s, i) => (
          <g key={i}>
            <path
              d={linePath(s.values, x, scale)}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={SERIES_DASH[seriesIndex(i)]}
              className={SERIES_STROKE[seriesIndex(i)]}
            />
            {points(s.values, x, scale)
              .filter(p => allMarkers || p.i === active)
              .map(p => <SeriesMarker key={p.i} index={i} x={p.x} y={p.y} size={p.i === active ? 10 : 8} />)}
          </g>
        ))}
        <CategoryAxis plot={plot} labels={labels} />
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={labels[active] ?? ""}
            rows={series.map((s, i) => ({ name: s.name, swatch: <LineSwatch index={i} />, value: formatValue(s.values[active] ?? null, unit) }))}
          />
        )}
      </ChartTooltip>
    </>
  );
}

function Guide({ plot, x }: { plot: PlotArea; x: number }) {
  return <line x1={x} x2={x} y1={plot.top} y2={plot.top + plot.height} strokeWidth="1" className="stroke-muted-foreground" shapeRendering="crispEdges" />;
}
