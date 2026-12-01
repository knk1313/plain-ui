// グラフの目盛りと、文字の幅の見積もり。どのグラフでも同じ計算を使う（docs/chart/axis.md の「軸と目盛り」）

import { LABEL_GAP } from "./spacing.js";
import type { ChartSeries } from "./types.js";

// 軸の文字の大きさ（text-xs）
export const AXIS_FONT_SIZE = 12;

// 値の範囲を、区切りのよい目盛りに分ける。0 を必ず含める（docs/chart/axis.md の CHART-003）。
// includeZero を false にしたときだけ、0 を含めずに値の範囲で分ける。折れ線グラフで、使う側が選んだときだけに使う。
// count は、目盛りの数のおおよその目安。値がすべて同じときや、値がないときも、2つ以上の目盛りを返す
export function niceTicks(min: number, max: number, count: number, includeZero = true): number[] {
  let lo = includeZero ? Math.min(min, 0) : min;
  let hi = includeZero ? Math.max(max, 0) : max;
  if (lo === hi) hi = lo + 1;
  const step = niceStep((hi - lo) / Math.max(count, 1));
  const first = Math.floor(lo / step);
  const last = Math.ceil(hi / step);
  const ticks: number[] = [];
  // 小数の誤差（0.1 + 0.2 など）を、目盛りの値に残さない
  for (let i = first; i <= last; i++) ticks.push(Number((i * step).toPrecision(12)));
  return ticks;
}

// 左右に値の軸を置くグラフ（ComboChart）の、2つの軸の目盛り。
// どちらの軸も 0 を含め（CHART-003）、0 より下と上の目盛りの数を2つの軸でそろえる。
// 目盛りが同じ高さに並ぶので、目盛りの線は左の軸の線を共有でき、0 の線も1本になる。
// それぞれの軸の間隔は、そろえた数の目盛りに値が収まる、いちばん小さい区切りのよい間隔にする
export function alignedTicks(left: [number, number], right: [number, number], count: number): [number[], number[]] {
  const a = niceTicks(left[0], left[1], count);
  const b = niceTicks(right[0], right[1], count);
  const below = (ticks: number[]) => ticks.filter(t => t < 0).length;
  const above = (ticks: number[]) => ticks.filter(t => t > 0).length;
  const neg = Math.max(below(a), below(b));
  const pos = Math.max(above(a), above(b));
  return [spreadTicks(left, neg, pos), spreadTicks(right, neg, pos)];
}

// 0 の下に neg 個、上に pos 個の目盛りを、値の範囲が収まる区切りのよい間隔で並べる
function spreadTicks(range: [number, number], neg: number, pos: number): number[] {
  const lo = Math.min(range[0], 0);
  const hi = Math.max(range[1], 0);
  const need = Math.max(neg > 0 ? -lo / neg : 0, pos > 0 ? hi / pos : 0);
  const step = need > 0 ? niceStep(need) : 1;
  const ticks: number[] = [];
  for (let i = -neg; i <= pos; i++) ticks.push(Number((i * step).toPrecision(12)));
  return ticks;
}

// 1、2、2.5、5、10 に10の累乗を掛けた、区切りのよい間隔。raw 以上で最も小さい値を返す
export function niceStep(raw: number): number {
  const exp = 10 ** Math.floor(Math.log10(raw));
  const f = raw / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
}

// 系列のすべての値の、最小と最大。値がなければ [0, 0]
export function valueRange(series: readonly ChartSeries[]): [number, number] {
  const values = series.flatMap(s => s.values).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  if (values.length === 0) return [0, 0];
  return [Math.min(...values), Math.max(...values)];
}

// 値が1つでもあるか。項目がないときと、すべての値が null のときは、空の状態を出す
export function hasValues(labels: readonly string[], series: readonly ChartSeries[]): boolean {
  return labels.length > 0 && series.some(s => s.values.some(v => typeof v === "number" && Number.isFinite(v)));
}

// 目盛りの数の目安。高さ48pxに1つにし、2〜6つに収める
export function tickCount(plotHeight: number): number {
  return Math.min(6, Math.max(2, Math.round(plotHeight / 48)));
}

// 文字の幅の見積もり。描く前に軸の幅とラベルの間引きを決めるため、文字の種類で幅を見積もる。
// 漢字、かな、全角の記号は1文字を字の大きさと同じ幅、それ以外は0.6倍の幅にする
export function textWidth(text: string, fontSize = AXIS_FONT_SIZE): number {
  let width = 0;
  for (const ch of text) width += /[　-鿿豈-﫿＀-￯]/.test(ch) ? fontSize : fontSize * 0.6;
  return width;
}

// 幅に収まらない文字を、末尾を「…」にして切り詰める。切り詰めない文字は、そのまま返す
export function truncate(text: string, maxWidth: number, fontSize = AXIS_FONT_SIZE): string {
  if (textWidth(text, fontSize) <= maxWidth) return text;
  const ellipsis = "…";
  let out = "";
  for (const ch of text) {
    if (textWidth(out + ch + ellipsis, fontSize) > maxWidth) break;
    out += ch;
  }
  return out + ellipsis;
}

// 項目の軸のラベルの、間引きの間隔と、1つのラベルに使える幅。
// ラベルは斜めにしない（CHART-006）。重なるときは、間をあけて出し、それでも長いラベルは切り詰める。
// 隣り合うラベルの間は、LABEL_GAP（S）より狭くしない
export const LABEL_MAX = 96;

export function labelLayout(labels: readonly string[], band: number, fontSize = AXIS_FONT_SIZE): { step: number; maxWidth: number } {
  const longest = Math.max(0, ...labels.map(label => textWidth(label, fontSize)));
  if (longest + LABEL_GAP <= band) return { step: 1, maxWidth: band - LABEL_GAP };
  const need = Math.min(longest, LABEL_MAX) + LABEL_GAP;
  const step = Math.max(1, Math.ceil(need / Math.max(band, 1)));
  return { step, maxWidth: step * band - LABEL_GAP };
}
