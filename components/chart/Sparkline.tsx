import { linePath } from "./line.js";
import { SERIES_STROKE } from "./series.js";

export interface SparklineProps {
  /** 古い順に並べた値。値のない項目は null にし、そこで線を切る */
  values: ReadonlyArray<number | null>;
}

// 描く座標の大きさ。置いた場所の幅と高さに引き伸ばし、線の太さは vector-effect で引き伸ばさない
const VIEW = 100;

// 軸、目盛り、凡例、ツールチップのない、小さな折れ線。統計カードのように、数値と差のそばで推移の形だけを見せる。
// 系列は1つなので、1つ目の系列の白黒の実線で描く（docs/chart/color.md の「色」）。
// 値の軸は 0 から始めず、値のいちばん小さいものを下の端、いちばん大きいものを上の端にする（CHART-003 の例外）。
// 目盛りがなく量を読ませないので、変化の形が見える高さを使う。値がすべて同じなら、高さの中央に横の線を引く。
// 値は数値と差で読み上げるので、図は読み上げから外す。グラフの部品の中だけで使い、書き出さない
export function Sparkline({ values }: SparklineProps) {
  const numbers = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const min = Math.min(...numbers);
  const max = Math.max(...numbers);
  const span = max - min;
  const step = VIEW / Math.max(values.length - 1, 1);
  const x = (i: number) => i * step;
  const y = (value: number) => (span === 0 ? VIEW / 2 : VIEW - ((value - min) / span) * VIEW);

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      preserveAspectRatio="none"
      className="block h-10 w-full overflow-visible"
    >
      <path
        d={linePath(values, x, y)}
        fill="none"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        className={SERIES_STROKE[0]}
      />
    </svg>
  );
}
