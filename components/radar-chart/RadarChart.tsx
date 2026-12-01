"use client";

import { useEffect } from "react";
import { formatNumber } from "../../lib/number.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { AXIS_FONT_SIZE, niceTicks, tickCount, truncate, valueRange } from "../chart/scale.js";
import { LineSwatch, SERIES_DASH, SERIES_STROKE, SeriesMarker, seriesIndex } from "../chart/series.js";
import { LABEL_GAP, SPACE_XS } from "../chart/spacing.js";
import type { ChartProps, ChartSeries } from "../chart/types.js";
import { ChartTooltipContent, usePointerPick } from "../chart/useChartHover.js";
import { LABEL_MAX, TOP_LABEL_OFFSET, axisAngle, layoutRadar, nearestAxis, radarPath, type RadarArea } from "./geometry.js";

export type RadarChartProps = ChartProps;

// 複数の項目の値を、中心から伸ばした軸の上の多角形で比べる。軸は、項目（labels）ごとに1本ずつ、真上から時計回りに並べる。
// 系列は、色に加えて、折れ線と同じ線の種類と印の形で描き分ける（docs/chart/color.md の CHART-002）。
// 多角形は塗らない（CHART-023）。値のない項目（null）では線を切り、前後の頂点をつながない
export function RadarChart(props: RadarChartProps) {
  useRadarWarning(props.labels, props.series);
  return (
    <ChartFrame {...props} component="RadarChart" swatch={i => <LineSwatch index={i} />}>
      {size => <RadarPlot {...props} {...size} />}
    </ChartFrame>
  );
}

// 項目が3つより少ないと、多角形にならない。負の値は、中心より内側に描けない。どちらも開発時に1回だけ知らせる
function useRadarWarning(labels: readonly string[], series: readonly ChartSeries[]) {
  const few = labels.length > 0 && labels.length < MIN_AXES;
  const negative = valueRange(series)[0] < 0;
  useEffect(() => {
    if (few) console.warn(`RadarChart: 項目は${MIN_AXES}つ以上にする。2つまでなら BarChart で比べる`);
  }, [few]);
  useEffect(() => {
    if (negative) console.warn("RadarChart: 値は0以上にする。中心を0にして描くので、負の値は中心に描く");
  }, [negative]);
}

const MIN_AXES = 3;

function RadarPlot({ labels, series, unit, width, height }: RadarChartProps & { width: number; height: number }) {
  const area = layoutRadar(labels, width, height);
  const { cx, cy, radius } = area;
  const count = labels.length;
  // 中心を0にする（CHART-003）。目盛りは、半径48pxに1つを目安にする
  const ticks = niceTicks(0, Math.max(0, valueRange(series)[1]), tickCount(radius));
  const top = ticks[ticks.length - 1];
  const hover = usePointerPick((x, y) => nearestAxis(x, y, area, count));
  const active = hover.index;

  const at = (i: number, r: number) => {
    const angle = axisAngle(i, count);
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };
  const point = (i: number, value: number) => at(i, (Math.max(0, value) / top) * radius);
  const ring = (r: number) => labels.map((_, i) => `${i === 0 ? "M" : "L"}${at(i, r).x} ${at(i, r).y}`).join("") + "Z";

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {/* 目盛りの同心の多角形。いちばん内側（0）は中心の点なので描かない */}
        {ticks.slice(1).map(tick => (
          <path key={tick} d={ring((tick / top) * radius)} fill="none" strokeWidth="1" className="stroke-border" />
        ))}
        {/* 軸の線。マウスを乗せている項目の軸は、muted-foreground で濃くする */}
        {labels.map((_, i) => {
          const end = at(i, radius);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              strokeWidth="1"
              className={i === active ? "stroke-muted-foreground" : "stroke-border"}
            />
          );
        })}
        {/* 目盛りの値。1つ目の軸（真上）の左に、目盛りの線の頂点のすぐ上に書く。中心の0は、ほかの軸の線と重なるので書かない */}
        {ticks.slice(1).map(tick => (
          <text
            key={tick}
            x={cx - LABEL_GAP}
            y={cy - (tick / top) * radius - SPACE_XS}
            textAnchor="end"
            className="fill-muted-foreground text-xs"
          >
            {formatNumber(tick)}
          </text>
        ))}
        {series.map((s, i) => (
          <g key={i}>
            <path
              d={radarPath(s.values, point)}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={SERIES_DASH[seriesIndex(i)]}
              className={SERIES_STROKE[seriesIndex(i)]}
            />
            {s.values.map((value, j) => {
              if (typeof value !== "number" || !Number.isFinite(value)) return null;
              const p = point(j, value);
              return <SeriesMarker key={j} index={i} x={p.x} y={p.y} size={j === active ? 10 : 8} />;
            })}
          </g>
        ))}
        <AxisLabels labels={labels} area={area} width={width} at={at} />
        {/* マウスの位置を受け取る、透明な受け皿。図と項目の名前の範囲を覆う */}
        <circle cx={cx} cy={cy} r={radius + LABEL_GAP + AXIS_FONT_SIZE} fill="transparent" {...hover.handlers} />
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

// 項目の名前。軸の先から LABEL_GAP だけ外に、軸の向きに合わせて置く。
// 右の軸は名前の左端を、左の軸は右端を、真上と真下の軸は中央を合わせる。上下の向きに合わせて、文字の高さの半分まで上下にずらす。
// 真上の軸（1つ目）の名前は、いちばん外の目盛りの値と重ならないように、その上に置く（TOP_LABEL_OFFSET）。
// 斜めにしない（CHART-006）。svg の幅に収まらない名前は「…」で切り詰める。全文はツールチップと値の表で読める
function AxisLabels({
  labels,
  area,
  width,
  at,
}: {
  labels: readonly string[];
  area: RadarArea;
  width: number;
  at: (i: number, r: number) => { x: number; y: number };
}) {
  return (
    <g>
      {labels.map((label, i) => {
        const angle = axisAngle(i, labels.length);
        const cos = Math.cos(angle);
        const { x, y } = i === 0 ? { x: area.cx, y: area.cy - area.radius - TOP_LABEL_OFFSET - AXIS_FONT_SIZE / 2 } : at(i, area.radius + LABEL_GAP);
        const anchor = Math.abs(cos) < 0.1 ? "middle" : cos > 0 ? "start" : "end";
        const room = anchor === "middle" ? Math.min(2 * x, 2 * (width - x)) : anchor === "start" ? width - x : x;
        return (
          <text
            key={i}
            x={x}
            y={i === 0 ? y : y + (Math.sin(angle) * AXIS_FONT_SIZE) / 2}
            textAnchor={anchor}
            dominantBaseline="middle"
            className="fill-muted-foreground text-xs"
          >
            {truncate(label, Math.min(LABEL_MAX, room))}
          </text>
        );
      })}
    </g>
  );
}
