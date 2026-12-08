"use client";

import { useEffect } from "react";
import { CategoryAxis, HoverGuide, ValueAxis, layoutPlot } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { valueRange } from "../chart/scale.js";
import { AREA_OPACITY, AreaSwatch, MARKER_MIN_BAND, SERIES_DASH, SERIES_FILL, SERIES_STROKE, SeriesMarker, emphasisIndex, isDeemphasized, seriesIndex } from "../chart/series.js";
import type { ChartProps, ChartSeries } from "../chart/types.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface AreaChartProps extends ChartProps {
  /**
   * 系列を積み上げるか。省いたときは false（系列ごとに 0 から塗り、重ねる）。
   * true にすると、1つ目の系列を下にして順に積み上げ、いちばん上の縁が合計になる。
   * 足し合わせて意味のある、0 以上の量だけを積み上げる（docs/chart/drawing.md の CHART-010、CHART-011）
   */
  stacked?: boolean;
  /**
   * 強調したい系列の名前（series の name と一致させる）。指定すると、その系列だけ通常の面と線（色・線の種類・印）で描き、
   * ほかの系列はグレー（muted-foreground）の実線と面にする。凡例・ツールチップ・値の表は、系列の数によらず全系列分出す
   */
  emphasis?: string;
}

// 時間に沿った推移と量を、折れ線の下を塗った面で示す。値の軸は、量を面で見せるので、いつも 0 から始める（CHART-003）。
// 系列は、色に加えて、上の縁の線の種類と印の形で描き分ける（CHART-002）。面は薄く塗り、重なった後ろの系列を隠さない。
// 値のない項目（null）では、面と線を切る
export function AreaChart({ stacked = false, ...props }: AreaChartProps) {
  useStackWarning(stacked, props.series);
  return (
    <ChartFrame {...props} component="AreaChart" swatch={i => <AreaSwatch index={i} />}>
      {size => <AreaPlot {...props} stacked={stacked} {...size} />}
    </ChartFrame>
  );
}

// 積み上げる系列に負の値があるときに、開発時に1回だけ知らせる
function useStackWarning(stacked: boolean, series: readonly ChartSeries[]) {
  const negative = stacked && series.some(s => s.values.some(v => typeof v === "number" && v < 0));
  useEffect(() => {
    if (negative) console.warn("AreaChart: 積み上げる系列に、負の値を入れない。負の値は stacked を外して描く（docs/chart/drawing.md の CHART-011）");
  }, [negative]);
}

const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** 1つの系列の、項目ごとの下の縁と上の縁。値のない項目は null */
type Layer = ReadonlyArray<{ base: number; top: number } | null>;

// 系列ごとの下の縁と上の縁を決める。積み上げないときは、どの系列も 0 から塗る。
// 積み上げるときは、それより前の系列の値の和を下の縁にする。値のない項目は、和に 0 として足し、その系列の面は切る
function layers(series: readonly ChartSeries[], count: number, stacked: boolean): Layer[] {
  const sums = Array<number>(count).fill(0);
  return series.map(s =>
    Array.from({ length: count }, (_, i) => {
      const value = s.values[i];
      if (!isValue(value)) return null;
      const base = stacked ? sums[i] : 0;
      if (stacked) sums[i] += value;
      return { base, top: base + value };
    }),
  );
}

// 値の軸の範囲。積み上げるときは、積み上げた縁の最小と最大にする
function layerRange(series: readonly ChartSeries[], all: readonly Layer[], stacked: boolean): [number, number] {
  if (!stacked) return valueRange(series);
  const edges = all.flatMap(layer => layer.flatMap(p => (p ? [p.base, p.top] : [])));
  return edges.length === 0 ? [0, 0] : [Math.min(...edges), Math.max(...edges)];
}

// 値のある項目が続く区間ごとに分ける。値のない項目で、面と線を切る
function runs(layer: Layer): Array<Array<{ i: number; base: number; top: number }>> {
  const out: Array<Array<{ i: number; base: number; top: number }>> = [];
  let run: Array<{ i: number; base: number; top: number }> = [];
  layer.forEach((p, i) => {
    if (!p) {
      if (run.length > 0) out.push(run);
      run = [];
      return;
    }
    run.push({ i, ...p });
  });
  if (run.length > 0) out.push(run);
  return out;
}

function AreaPlot({ labels, series, unit, stacked = false, emphasis, width, height }: AreaChartProps & { width: number; height: number }) {
  const all = layers(series, labels.length, stacked);
  const { plot, scale } = layoutPlot(layerRange(series, all, stacked), width, height);
  const hover = useChartHover(plot, labels.length);
  const band = plot.width / Math.max(labels.length, 1);
  const x = (i: number) => plot.left + band * (i + 0.5);
  const active = hover.index;
  const allMarkers = band >= MARKER_MIN_BAND;
  const segments = all.map(runs);
  const emphasized = emphasisIndex(series, emphasis);

  // 面の d：上の縁を左から右へ、下の縁を右から左へ引いて閉じる
  const areaPath = (run: ReturnType<typeof runs>[number]) =>
    run.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i)} ${scale.y(p.top)}`).join("") +
    [...run].reverse().map(p => `L${x(p.i)} ${scale.y(p.base)}`).join("") +
    "Z";
  const linePath = (run: ReturnType<typeof runs>[number]) => run.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i)} ${scale.y(p.top)}`).join("");

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        <ValueAxis plot={plot} scale={scale} />
        {/* 面を先にすべて塗り、その上に線と印を描く。後の系列の面で、前の系列の線を隠さない */}
        {segments.map((runList, i) => (
          <path
            key={i}
            d={runList.map(areaPath).join("")}
            fillOpacity={AREA_OPACITY}
            className={isDeemphasized(i, emphasized) ? "fill-muted-foreground" : SERIES_FILL[seriesIndex(i)]}
          />
        ))}
        {active !== null && <HoverGuide plot={plot} x={x(active)} />}
        {segments.map((runList, i) => {
          const muted = isDeemphasized(i, emphasized);
          return (
            <g key={i}>
              <path
                d={runList.map(linePath).join("")}
                fill="none"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={muted ? undefined : SERIES_DASH[seriesIndex(i)]}
                className={muted ? "stroke-muted-foreground" : SERIES_STROKE[seriesIndex(i)]}
              />
              {runList
                .flat()
                .filter(p => allMarkers || p.i === active)
                .map(p => <SeriesMarker key={p.i} index={i} x={x(p.i)} y={scale.y(p.top)} size={p.i === active ? 10 : 8} muted={muted} />)}
            </g>
          );
        })}
        <CategoryAxis plot={plot} labels={labels} />
        {/* マウスの位置と、タッチで押した位置を受け取る、透明な受け皿 */}
        <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={labels[active] ?? ""}
            rows={series.map((s, i) => ({ name: s.name, swatch: <AreaSwatch index={i} />, value: formatValue(s.values[active] ?? null, unit) }))}
          />
        )}
      </ChartTooltip>
    </>
  );
}
