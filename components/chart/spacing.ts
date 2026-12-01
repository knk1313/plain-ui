// グラフの間隔（px）。SVG の中と、位置を計算で決めるところ（ツールチップ）で使う値を、ここだけに置く。
// 値は docs/spacing.md の5段階（XS 4px、S 8px、M 16px）から選ぶ。どこにどの段を使うかは docs/chart/size-and-spacing.md の「間隔」に書く。
// HTML の部分（枠、凡例、ツールチップの内側）は、同じ段の Tailwind のクラス（gap-1、gap-2、gap-4 など）で書く

/** docs/spacing.md の XS */
export const SPACE_XS = 4;
/** docs/spacing.md の S */
export const SPACE_S = 8;
/** docs/spacing.md の M */
export const SPACE_M = 16;
/** docs/spacing.md の L */
export const SPACE_L = 24;

/** 目盛りの値・項目の名前と、描く領域の間。隣り合う項目の名前どうしの最小の間も同じにする（S） */
export const LABEL_GAP = SPACE_S;

/** 同じ項目の中で並べた棒どうしの間（XS） */
export const BAR_GAP = SPACE_XS;

/** ヒートマップのセルどうしの間（XS）。セルに書く値と、セルの端の間の最小も同じにする */
export const CELL_GAP = SPACE_XS;

/**
 * 隣り合う項目の棒の群どうしの間。L、M、S のうち、項目の帯の幅の1/3以下で最も大きい段にする（帯がとても狭いときも S）。
 * 群どうしの間は、いつも群の中の棒どうしの間（XS）より広くなる
 */
export function groupGap(band: number): number {
  return [SPACE_L, SPACE_M].find(gap => gap * 3 <= band) ?? SPACE_S;
}

/** ファネルの段階どうしの間と、段階の割合と値の間（M）。段階の名前と棒の間は LABEL_GAP（S）にし、段階の中を近づける */
export const STAGE_GAP = SPACE_M;

/** ツールチップと、マウスの位置の間（M）。マウスの矢印にツールチップが重ならない幅にする */
export const TOOLTIP_OFFSET = SPACE_M;

/** ツールチップを、画面の端から離す幅（S） */
export const TOOLTIP_EDGE = SPACE_S;

/** 円形の進みのリングどうしの間（XS）。マウスを乗せたリングの外側の線は、この間に描く */
export const RING_GAP = SPACE_XS;

/** サンキー図の、同じ段に並べた項目どうしの間（M）。項目の名前（文字の高さ12px）が上下で重ならない間にする */
export const NODE_GAP = SPACE_M;
