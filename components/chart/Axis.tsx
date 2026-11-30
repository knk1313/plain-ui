// 軸と目盛り（docs/chart.md の「軸と目盛り」）。
// 目盛りの線は border の色で控えめに引き、値は 4.5:1 以上の muted-foreground の文字で、線のすぐ左に書く（docs/color.md の「グラフ、チャート」）

import { formatNumber } from "../../lib/number.js";
import { AXIS_FONT_SIZE, labelLayout, niceTicks, textWidth, tickCount, truncate } from "./scale.js";
import { LABEL_GAP, SPACE_XS } from "./spacing.js";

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

// 描く領域の外側（docs/chart.md の「間隔」）。
// 上は、いちばん上の目盛りの値（線の高さの中央に書く）の上半分が収まる分だけあける。軸の名前や凡例との間は、枠の HTML の S で作る。
// 右はあけず、描く領域の右端を、名前や「表で見る」の右端にそろえる。
// 下は、項目の名前と描く領域の間（S）と、名前の文字の高さだけにする。グラフの下の余白は、置いた場所（カードの内側など）に任せる
const PAD_TOP = AXIS_FONT_SIZE / 2;
const X_AXIS_HEIGHT = LABEL_GAP + AXIS_FONT_SIZE;

// 値の範囲と svg の大きさから、描く範囲と値の軸を決める。
// 値の軸の幅は、いちばん長い目盛りの値に合わせる。
// includeZero を false にすると、値の軸を 0 より上から始められる。折れ線グラフで、使う側が選んだときだけに使う（CHART-003）
export function layoutPlot(
  range: [number, number],
  width: number,
  height: number,
  includeZero = true,
): { plot: PlotArea; scale: ValueScale } {
  const plotHeight = Math.max(height - PAD_TOP - X_AXIS_HEIGHT, 1);
  const ticks = niceTicks(range[0], range[1], tickCount(plotHeight), includeZero);
  const axisWidth = Math.ceil(Math.max(...ticks.map(t => textWidth(formatNumber(t))))) + LABEL_GAP;
  const plot = { left: axisWidth, top: PAD_TOP, width: Math.max(width - axisWidth, 1), height: plotHeight };
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const y = (value: number) => plot.top + plot.height - ((value - lo) / (hi - lo)) * plot.height;
  return { plot, scale: { ticks, y } };
}

// 値の軸：目盛りの横線と値。0 の線は、ほかの目盛りの線より濃くする。
// 目盛りが 0 を含まないとき（0 より上から始めた折れ線）は、0 に近い側の端の線に、省略の印を付ける（docs/chart.md の「軸と目盛り」）
export function ValueAxis({ plot, scale }: { plot: PlotArea; scale: ValueScale }) {
  const lo = scale.ticks[0];
  const hi = scale.ticks[scale.ticks.length - 1];
  const breakAt = lo > 0 ? lo : hi < 0 ? hi : null;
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
      {breakAt !== null && <AxisBreak x={plot.left} y={scale.y(breakAt)} />}
    </g>
  );
}

// 省略の印の、斜めの線1本の高さ（px）。形の大きさで、間隔ではない
const BREAK_HEIGHT = 8;

// 軸を途中から始めたことを示す、省略の印。端の線の左端に、2本の斜めの線を重ねる。
// 線の間は XS、描く領域の左端からも XS 離す（docs/chart.md の「間隔」）
function AxisBreak({ x, y }: { x: number; y: number }) {
  const h = BREAK_HEIGHT / 2;
  return (
    <g data-axis-break="" strokeWidth="1.5" className="stroke-muted-foreground">
      {[SPACE_XS, SPACE_XS * 2].map(dx => (
        <line key={dx} x1={x + dx - h / 2} y1={y + h} x2={x + dx + h / 2} y2={y - h} />
      ))}
    </g>
  );
}

// マウスを乗せている項目の位置に引く、縦の案内の線（折れ線とエリア）
export function HoverGuide({ plot, x }: { plot: PlotArea; x: number }) {
  return <line x1={x} x2={x} y1={plot.top} y2={plot.top + plot.height} strokeWidth="1" className="stroke-muted-foreground" shapeRendering="crispEdges" />;
}

// 項目の軸：項目の名前を、それぞれの帯の中央の下に書く。
// 斜めにしない（CHART-006）。重なるときは間引き、それでも長い名前は「…」で切り詰める。全文はツールチップと値の表で読める
export function CategoryAxis({ plot, labels }: { plot: PlotArea; labels: readonly string[] }) {
  const band = plot.width / Math.max(labels.length, 1);
  const { step, maxWidth } = labelLayout(labels, band);
  const y = plot.top + plot.height + LABEL_GAP;
  const right = plot.left + plot.width;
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
