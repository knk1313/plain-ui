// 軸と目盛り（docs/chart/axis.md の「軸と目盛り」）。
// 目盛りの線は border の色で控えめに引き、値は 4.5:1 以上の muted-foreground の文字で、線のすぐ左に書く（docs/color/data-viz.md の「グラフ、チャート」）

import { formatNumber } from "../../lib/number.js";
import { AXIS_FONT_SIZE, alignedTicks, labelLayout, niceTicks, textWidth, tickCount, truncate } from "./scale.js";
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

// 描く領域の外側（docs/chart/size-and-spacing.md の「間隔」）。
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
  const plotHeight = plotHeightOf(height);
  const ticks = niceTicks(range[0], range[1], tickCount(plotHeight), includeZero);
  const leftWidth = axisWidth(ticks);
  const plot = { left: leftWidth, top: PAD_TOP, width: Math.max(width - leftWidth, 1), height: plotHeight };
  return { plot, scale: valueScale(plot, ticks) };
}

// 左と右に値の軸を置くときの、描く範囲と2つの値の軸（ComboChart で、単位の違う系列を描くとき）。
// 2つの軸の目盛りは同じ高さにそろえる（alignedTicks）。右の軸の幅も、いちばん長い目盛りの値に合わせる
export function layoutDualPlot(
  left: [number, number],
  right: [number, number],
  width: number,
  height: number,
): { plot: PlotArea; scale: ValueScale; rightScale: ValueScale } {
  const plotHeight = plotHeightOf(height);
  const [leftTicks, rightTicks] = alignedTicks(left, right, tickCount(plotHeight));
  const leftWidth = axisWidth(leftTicks);
  const rightWidth = axisWidth(rightTicks);
  const plot = { left: leftWidth, top: PAD_TOP, width: Math.max(width - leftWidth - rightWidth, 1), height: plotHeight };
  return { plot, scale: valueScale(plot, leftTicks), rightScale: valueScale(plot, rightTicks) };
}

function plotHeightOf(height: number): number {
  return Math.max(height - PAD_TOP - X_AXIS_HEIGHT, 1);
}

// 値の軸の幅：いちばん長い目盛りの値と、描く領域との間（S）
function axisWidth(ticks: readonly number[]): number {
  return Math.ceil(Math.max(...ticks.map(t => textWidth(formatNumber(t))))) + LABEL_GAP;
}

function valueScale(plot: PlotArea, ticks: number[]): ValueScale {
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const y = (value: number) => plot.top + plot.height - ((value - lo) / (hi - lo)) * plot.height;
  return { ticks, y };
}

// 値の軸：目盛りの横線と値。0 の線は、ほかの目盛りの線より濃くする。
// 目盛りが 0 を含まないとき（0 より上から始めた折れ線）は、0 に近い側の端の線に、省略の印を付ける（docs/chart/axis.md の「軸と目盛り」）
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
// 線の間は XS、描く領域の左端からも XS 離す（docs/chart/size-and-spacing.md の「間隔」）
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

// 右の値の軸：目盛りの値だけを、描く領域の右端のすぐ右に書く。
// 目盛りの線は、同じ高さにそろえた左の軸（ValueAxis）の線を使い、二重に引かない
export function RightValueAxis({ plot, scale }: { plot: PlotArea; scale: ValueScale }) {
  const x = plot.left + plot.width + LABEL_GAP;
  return (
    <g>
      {scale.ticks.map(tick => (
        <text key={tick} x={x} y={scale.y(tick)} textAnchor="start" dominantBaseline="middle" className="fill-muted-foreground text-xs">
          {formatNumber(tick)}
        </text>
      ))}
    </g>
  );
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

/** 横の値の軸。目盛りの値と、値から横の位置への変換。横の軸も値の軸のグラフ（散布図）で使う */
export interface HorizontalValueScale {
  ticks: number[];
  x: (value: number) => number;
}

// 横の値の軸の目盛りを決める。目盛りの数は幅48pxに1つ、2〜6つを目安にし、隣り合う目盛りの値の間が LABEL_GAP（S）より狭くなるなら減らす。
// includeZero を false にすると、0 を含めずに値の範囲で分ける（DumbbellChart が、変化の形を読ませたいときに使う。CHART-003）
export function horizontalTicks(range: [number, number], plotWidth: number, includeZero = true): number[] {
  for (let count = tickCount(plotWidth); count >= 1; count--) {
    const ticks = niceTicks(range[0], range[1], count, includeZero);
    const widest = Math.max(...ticks.map(t => textWidth(formatNumber(t))));
    if (count === 1 || plotWidth / (ticks.length - 1) >= widest + LABEL_GAP) return ticks;
  }
  return niceTicks(range[0], range[1], 1, includeZero);
}

// 横と縦の両方が値の軸のグラフ（散布図）の、描く範囲と2つの値の軸を決める。
// 縦の値の軸は layoutPlot と同じに決める。横の値の軸の目盛りの値は、目盛りの線の真下の中央に書くので、
// 両端の値が svg の外へはみ出さない分だけ、描く領域の左右を狭める（右は、いちばん右の目盛りの値の半分）
export function layoutScatterPlot(
  xRange: [number, number],
  yRange: [number, number],
  width: number,
  height: number,
): { plot: PlotArea; xScale: HorizontalValueScale; yScale: ValueScale } {
  const { plot: base, scale: yScale } = layoutPlot(yRange, width, height);
  // 先に、右端の余白を見込まずに目盛りを決め、両端の値の幅から左右の余白を決める
  let ticks = horizontalTicks(xRange, base.width);
  const half = (t: number) => textWidth(formatNumber(t)) / 2;
  const left = Math.max(base.left, Math.ceil(half(ticks[0])));
  const right = Math.ceil(half(ticks[ticks.length - 1]));
  const plotWidth = Math.max(width - left - right, 1);
  ticks = horizontalTicks(xRange, plotWidth);
  const plot = { ...base, left, width: plotWidth };
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const x = (value: number) => plot.left + ((value - lo) / (hi - lo)) * plot.width;
  // 縦の値の軸は、描く範囲の高さが変わらないので、そのまま使う
  return { plot, xScale: { ticks, x }, yScale };
}

// 横の値の軸：目盛りの縦線と、描く領域の下の値。0 の線は、ほかの目盛りの線より濃くする
export function HorizontalValueAxis({ plot, scale }: { plot: PlotArea; scale: HorizontalValueScale }) {
  const y = plot.top + plot.height + LABEL_GAP;
  return (
    <g>
      {scale.ticks.map(tick => {
        const x = scale.x(tick);
        return (
          <g key={tick}>
            <line
              x1={x}
              x2={x}
              y1={plot.top}
              y2={plot.top + plot.height}
              strokeWidth="1"
              className={tick === 0 ? "stroke-muted-foreground" : "stroke-border"}
              shapeRendering="crispEdges"
            />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="hanging" className="fill-muted-foreground text-xs">
              {formatNumber(tick)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
