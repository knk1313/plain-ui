// グラフの部品で共通の型

/** 1つの系列。values は、項目（labels）と同じ順・同じ数で並べる。値のない項目は null にする */
export interface ChartSeries {
  /** 系列の名前。凡例、ツールチップ、値の表の列の見出しに出す */
  name: string;
  values: ReadonlyArray<number | null>;
}

/** 棒グラフと折れ線グラフで共通の props */
export interface ChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「4月から6月にかけて、問い合わせが2倍に増えました。」のようにする */
  description: string;
  /** 項目の軸に並べる項目の名前（「4月」「5月」など） */
  labels: readonly string[];
  /** 系列。5つまで */
  series: readonly ChartSeries[];
  /** 値の単位（「件」「%」「MB」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 値の軸の名前（「問い合わせの数」）。単位があれば、後ろに括弧で付けて図の左上に出す */
  valueLabel?: string;
  /** 項目の軸の名前（「月」）。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /** 値が1つもないときの文。データがまだないときと、絞り込みの結果が0件のときで書き分ける。省いたときは「まだデータがありません。」 */
  emptyMessage?: string;
  /** 図の高さ（px）。省いたときは240。幅は、置いた場所の幅に合わせる */
  height?: number;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
  /**
   * 「表で見る」ボタンを出すか。省いたときは true。
   * false にすると、ボタンを出さず図だけを出し続ける。値の表は、見られない人のために sr-only で残したままにする（docs/chart/reading.md の CHART-004）
   */
  tableToggle?: boolean;
  /**
   * 図の上の名前（label）と要点の説明（description）を見た目に出すか。省いたときは true。
   * false にすると見た目からは消すが、figure の aria-labelledby・aria-describedby へは結んだまま、sr-only で読み上げに残す（docs/chart/reading.md の CHART-004）
   */
  title?: boolean;
}
