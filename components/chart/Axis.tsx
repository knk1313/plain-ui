// 軸と目盛り（docs/chart.md の「軸と目盛り」）。
// 目盛りの線は border の色で控えめに引き、値は 4.5:1 以上の muted-foreground の文字で、線のすぐ左に書く（docs/color.md の「グラフ、チャート」）

import { formatNumber } from "../../lib/number.js";
import { AXIS_FONT_SIZE, LABEL_GAP, labelLayout, niceTicks, textWidth, tickCount, truncate } from "./scale.js";

/** 描く範囲（px）。グラフの svg の中の座標 */
export interface PlotArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** 値の軸。目盛りの値と、値から縦の位置への変換 */
export interface ValueScale {
  ticks: number[];
  y: (value: number) => number;
}

// 上下の余白と、項目の軸のラベルの高さ
const PAD_TOP = 8;
const PAD_RIGHT = 8;
const X_AXIS_HEIGHT = AXIS_FONT_SIZE + LABEL_GAP * 2;

// 値の範囲と svg の大きさから、描く範囲と値の軸を決める。
// 値の軸の幅は、いちばん長い目盛りの値に合わせる
export function layoutPlot(range: [number, number], width: number, height: number): { plot: PlotArea; scale: ValueScale } {
  const plotHeight = Math.max(height - PAD_TOP - X_AXIS_HEIGHT, 1);
  const ticks = niceTicks(range[0], range[1], tickCount(plotHeight));
  const axisWidth = Math.ceil(Math.max(...ticks.map(t => textWidth(formatNumber(t))))) + LABEL_GAP;
  const plot = { left: axisWidth, top: PAD_TOP, width: Math.max(width - axisWidth - PAD_RIGHT, 1), height: plotHeight };
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const y = (value: number) => plot.top + plot.height - ((value - lo) / (hi - lo)) * plot.height;
  return { plot, scale: { ticks, y } };
}

// 値の軸：目盛りの横線と値。0 の線は、ほかの目盛りの線より濃くする
export function ValueAxis({ plot, scale }: { plot: PlotArea; scale: ValueScale }) {
  return (
    <g>
      {scale.ticks.map(tick => {
        const y = scale.y(tick);
        return (
          <g key={tick}>
            <line
              x1={plot.left}
              x2={plot.left + plot.width}
              y1={y}
              y2={y}
              strokeWidth="1"
              className={tick === 0 ? "stroke-muted-foreground" : "stroke-border"}
              shapeRendering="crispEdges"
            />
            <text x={plot.left - LABEL_GAP} y={y} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-xs">
              {formatNumber(tick)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// 項目の軸：項目の名前を、それぞれの帯の中央の下に書く。
// 斜めにしない（CHART-006）。重なるときは間引き、それでも長い名前は「…」で切り詰める。全文はツールチップと値の表で読める
export function CategoryAxis({ plot, labels }: { plot: PlotArea; labels: readonly string[] }) {
  const band = plot.width / Math.max(labels.length, 1);
  const { step, maxWidth } = labelLayout(labels, band);
  const y = plot.top + plot.height + LABEL_GAP;
  const right = plot.left + plot.width + PAD_RIGHT;
  return (
    <g>
      {labels.map((label, i) => {
        if (i % step !== 0) return null;
        const x = plot.left + band * (i + 0.5);
        // 両端の名前が svg の外へはみ出さないように、端までの距離の2倍に収める
        const room = Math.min(maxWidth, 2 * x, 2 * (right - x));
        return (
          <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="hanging" className="fill-muted-foreground text-xs">
            {truncate(label, room)}
          </text>
        );
      })}
    </g>
  );
}
