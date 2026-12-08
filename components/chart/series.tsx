// 系列の描き分け。色（chart-1〜chart-5）に加えて、線の種類、印の形、棒の模様でも描き分ける（docs/chart/color.md の CHART-002）。
// クラス名は組み立てず、系列の順にそのまま書く（docs/color/foundation.md の COLOR-002）

export const MAX_SERIES = 5;

export const SERIES_STROKE = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-3", "stroke-chart-4", "stroke-chart-5"] as const;
export const SERIES_FILL = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5"] as const;

// 線の種類。1つ目は実線、2つ目から破線、点線、一点鎖線、長い破線
export const SERIES_DASH = [undefined, "6 4", "2 3", "10 3 2 3", "14 4"] as const;

// 印の形。丸、四角、三角、ひし形、逆三角
type MarkerShape = "circle" | "square" | "triangle" | "diamond" | "triangle-down";
const SERIES_MARKER: readonly MarkerShape[] = ["circle", "square", "triangle", "diamond", "triangle-down"];

// 棒の模様。1つ目は塗りつぶし、2つ目から斜線、点、横線、格子
type BarPattern = "solid" | "diagonal" | "dots" | "horizontal" | "crosshatch";
const SERIES_PATTERN: readonly BarPattern[] = ["solid", "diagonal", "dots", "horizontal", "crosshatch"];

// 折れ線とエリアで、項目の帯がこれより広ければ、すべての点に印を描く。狭ければ、マウスを乗せた項目の点にだけ描く
export const MARKER_MIN_BAND = 16;

// エリアの面の不透明度。面は、重なった後ろの系列と、目盛りの線が透けて見える薄さにする。
// 系列の見分けと背景との3:1は、面ではなく、上の縁の線（線の種類）と印で受け持つ（docs/chart/color.md の「色」）
export const AREA_OPACITY = 0.2;

// 6つ目からは、同じ描き分けに戻る（6つ以上の系列は CHART-008 で禁止している。開発時に Chart が知らせる）
export const seriesIndex = (i: number) => i % MAX_SERIES;

// useId の値を、id と url(#…) に使える形にする
export const safeId = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, "");

interface MarkerProps {
  index: number;
  x: number;
  y: number;
  /** 印の幅と高さ（px） */
  size?: number;
  /**
   * 塗り方。solid は系列の色で塗りつぶす（折れ線の点）。
   * translucent は、中を半透明に塗り、輪郭を系列の色の線で描く（散布図の点）。重なった点が透けて見え、輪郭は背景と3:1以上に保つ
   */
  paint?: "solid" | "translucent";
  /** 強調表示（emphasis）で、ほかの系列をグレーにするときに true にする。形は系列のまま、色だけ muted-foreground にする */
  muted?: boolean;
}

// 散布図の点の、中の塗りの不透明度。重なった点が、下の点の輪郭を隠さない濃さにする（docs/chart/drawing.md の CHART-018）
export const POINT_FILL_OPACITY = 0.3;

// 系列の点の印。折れ線の点と、散布図の点に使う
export function SeriesMarker({ index, x, y, size = 8, paint = "solid", muted = false }: MarkerProps) {
  const i = seriesIndex(index);
  const r = size / 2;
  const fillClass = muted ? "fill-muted-foreground" : SERIES_FILL[i];
  const strokeClass = muted ? "stroke-muted-foreground" : SERIES_STROKE[i];
  const shape =
    paint === "solid"
      ? { className: fillClass }
      : { className: `${fillClass} ${strokeClass}`, fillOpacity: POINT_FILL_OPACITY, strokeWidth: 1.5 };
  switch (SERIES_MARKER[i]) {
    case "circle":
      return <circle cx={x} cy={y} r={r} {...shape} />;
    case "square":
      return <rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} {...shape} />;
    case "triangle":
      return <path d={`M${x} ${y - r * 1.1}L${x + r * 1.1} ${y + r * 0.8}L${x - r * 1.1} ${y + r * 0.8}Z`} {...shape} />;
    case "diamond":
      return <path d={`M${x} ${y - r * 1.2}L${x + r * 1.2} ${y}L${x} ${y + r * 1.2}L${x - r * 1.2} ${y}Z`} {...shape} />;
    case "triangle-down":
      return <path d={`M${x} ${y + r * 1.1}L${x + r * 1.1} ${y - r * 0.8}L${x - r * 1.1} ${y - r * 0.8}Z`} {...shape} />;
  }
}

// 棒の模様。<defs> の中に置き、棒の fill に patternFill(id) を渡す
export function SeriesPattern({ id, index }: { id: string; index: number }) {
  const i = seriesIndex(index);
  const stroke = SERIES_STROKE[i];
  const fill = SERIES_FILL[i];
  switch (SERIES_PATTERN[i]) {
    case "solid":
      return null;
    case "diagonal":
      return (
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" strokeWidth="3" className={stroke} />
        </pattern>
      );
    case "dots":
      return (
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.5" className={fill} />
        </pattern>
      );
    case "horizontal":
      return (
        <pattern id={id} width="6" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1.5" x2="6" y2="1.5" strokeWidth="2" className={stroke} />
        </pattern>
      );
    case "crosshatch":
      return (
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" strokeWidth="1.5" className={stroke} />
          <line x1="0" y1="3" x2="6" y2="3" strokeWidth="1.5" className={stroke} />
        </pattern>
      );
  }
}

// 棒の塗り。塗りつぶしの系列はクラスで、模様の系列は url(#id) で塗り、模様の周りを系列の色の線で囲む。
// muted にすると、強調表示（emphasis）でほかの系列をグレーにする。模様では見分けさせない背景の棒なので、模様は使わず muted-foreground で塗りつぶす
export function barPaint(patternId: string, index: number, muted = false): { fill?: string; className: string } {
  if (muted) return { className: "fill-muted-foreground" };
  const i = seriesIndex(index);
  if (SERIES_PATTERN[i] === "solid") return { className: SERIES_FILL[i] };
  return { fill: `url(#${patternId})`, className: SERIES_STROKE[i] };
}

/**
 * 強調表示（emphasis）で選んだ系列の番号。emphasis の名前と一致する系列を探す。
 * emphasis を渡さないか、一致する系列がなければ null（強調なし。すべての系列を通常どおり描く）
 */
export function emphasisIndex(series: readonly { name: string }[], emphasis?: string): number | null {
  if (emphasis === undefined) return null;
  const i = series.findIndex(s => s.name === emphasis);
  return i === -1 ? null : i;
}

/**
 * 強調表示で、この系列をグレー（de-emphasis）にするか。
 * 強調する系列を選んでいて（active が null でない）、かつこの系列がそれでないときに true
 */
export function isDeemphasized(index: number, active: number | null): boolean {
  return active !== null && index !== active;
}

// 凡例とツールチップに出す、棒の見本。模様は見本の中に持つ（グラフの svg を表に切り替えても使えるように）
export function BarSwatch({ id, index }: { id: string; index: number }) {
  const patternId = `${safeId(id)}-swatch`;
  const paint = barPaint(patternId, index);
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      <defs>
        <SeriesPattern id={patternId} index={index} />
      </defs>
      <rect x="1.5" y="1.5" width="13" height="13" strokeWidth="1.5" fill={paint.fill} className={paint.className} />
    </svg>
  );
}

// 凡例とツールチップに出す、折れ線の見本。線の種類と印の形を見せる
export function LineSwatch({ index }: { index: number }) {
  const i = seriesIndex(index);
  return (
    <svg aria-hidden="true" viewBox="0 0 24 16" className="h-4 w-6 shrink-0">
      <line x1="0" y1="8" x2="24" y2="8" strokeWidth="2" strokeDasharray={SERIES_DASH[i]} className={SERIES_STROKE[i]} />
      <SeriesMarker index={index} x={12} y={8} size={7} />
    </svg>
  );
}

// 凡例とツールチップに出す、エリアの見本。薄い面の上に、線の種類と印の形を見せる
export function AreaSwatch({ index }: { index: number }) {
  const i = seriesIndex(index);
  return (
    <svg aria-hidden="true" viewBox="0 0 24 16" className="h-4 w-6 shrink-0">
      <rect x="0" y="8" width="24" height="8" fillOpacity={AREA_OPACITY} className={SERIES_FILL[i]} />
      <line x1="0" y1="8" x2="24" y2="8" strokeWidth="2" strokeDasharray={SERIES_DASH[i]} className={SERIES_STROKE[i]} />
      <SeriesMarker index={index} x={12} y={8} size={7} />
    </svg>
  );
}

// 凡例とツールチップに出す、散布図の点の見本。図の点と同じく、半透明の塗りと系列の色の輪郭で、印の形を見せる
export function PointSwatch({ index }: { index: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      <SeriesMarker index={index} x={8} y={8} size={10} paint="translucent" />
    </svg>
  );
}
