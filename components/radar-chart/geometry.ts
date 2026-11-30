// レーダーチャートの形の計算（中心と半径、軸の向き、マウスに近い軸、多角形の線）。部品の中だけで使い、書き出さない

import { AXIS_FONT_SIZE, textWidth } from "../chart/scale.js";
import { LABEL_GAP, SPACE_XS } from "../chart/spacing.js";
import type { ChartSeries } from "../chart/types.js";

// 項目の名前に使う幅の上限。項目の軸（CategoryAxis）と同じ96pxにする
export const LABEL_MAX = 96;

/** 中心と半径。svg の中の座標 */
export interface RadarArea {
  cx: number;
  cy: number;
  radius: number;
}

// 軸の向き（ラジアン）。1つ目の軸を真上に置き、時計回りに等しい角度で並べる
export function axisAngle(index: number, count: number): number {
  return -Math.PI / 2 + (2 * Math.PI * index) / Math.max(count, 1);
}

// 真上の軸の先から、名前の文字の下端までの高さ。真上の軸の先のすぐ上（SPACE_XS）には、いちばん外の目盛りの値を書くので、
// 名前はその上に、SPACE_XS だけ離して置く
export const TOP_LABEL_OFFSET = SPACE_XS + AXIS_FONT_SIZE + SPACE_XS;

// svg の大きさと項目の名前から、中心と半径を決める。
// 左右には、項目の名前（96pxまで）と LABEL_GAP を置ける分をあける。上には、いちばん外の目盛りの値と真上の軸の名前を、
// 下には、LABEL_GAP と名前の文字の高さをあける。
// 狭い幅でも図が小さくなりすぎないように、半径は幅の1/4より小さくしない。そのときは、左右の名前を切り詰める
export function layoutRadar(labels: readonly string[], width: number, height: number): RadarArea {
  const longest = Math.min(LABEL_MAX, Math.max(0, ...labels.map(label => textWidth(label))));
  const top = TOP_LABEL_OFFSET + AXIS_FONT_SIZE;
  const bottom = LABEL_GAP + AXIS_FONT_SIZE;
  const byWidth = width / 2 - LABEL_GAP - longest;
  const byHeight = (height - top - bottom) / 2;
  const radius = Math.max(1, Math.min(byHeight, Math.max(byWidth, width / 4)));
  return { cx: width / 2, cy: top + Math.max(byHeight, 1), radius };
}

// マウスの位置から、中心から見た向きがいちばん近い軸を選ぶ
export function nearestAxis(x: number, y: number, area: RadarArea, count: number): number | null {
  if (count === 0) return null;
  const angle = Math.atan2(y - area.cy, x - area.cx) + Math.PI / 2;
  const step = (2 * Math.PI) / count;
  return ((Math.round(angle / step) % count) + count) % count;
}

// 系列の多角形の d。値のない項目で線を切る。最後の頂点から最初の頂点へは、どちらにも値があるときだけ閉じる
export function radarPath(values: ChartSeries["values"], point: (i: number, value: number) => { x: number; y: number }): string {
  const count = values.length;
  const present = (i: number) => typeof values[i] === "number" && Number.isFinite(values[i]);
  if (count > 0 && values.every((_, i) => present(i))) {
    return values.map((v, i) => `${i === 0 ? "M" : "L"}${point(i, v as number).x} ${point(i, v as number).y}`).join("") + "Z";
  }
  // 値のない項目の次から描き始め、ひと回りする。こうすると、最後の頂点から最初の頂点への線も、切らずにつなげる
  const start = values.findIndex((_, i) => !present(i)) + 1;
  let d = "";
  let drawing = false;
  for (let k = 0; k < count; k++) {
    const i = (start + k) % count;
    if (!present(i)) {
      drawing = false;
      continue;
    }
    const p = point(i, values[i] as number);
    d += `${drawing ? "L" : "M"}${p.x} ${p.y}`;
    drawing = true;
  }
  return d;
}
