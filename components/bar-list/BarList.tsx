"use client";

import { useEffect } from "react";
import { ChartFrame } from "../chart/ChartFrame.js";
import { formatValue } from "../chart/format.js";

/** 棒リストの1つの項目 */
export interface BarListItem {
  /** 項目の名前。長い名前も切り詰めずに折り返して出す */
  name: string;
  /** 値。0以上にする。値のない項目は null にする */
  value: number | null;
}

export interface BarListProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「契約書のフォルダに、ドキュメントの半分が集まっています。」のようにする */
  description: string;
  /** 項目。並べたい順（ふつうは値の大きい順）に渡す。部品は並べ替えない */
  items: readonly BarListItem[];
  /** 値の単位（「件」「%」「MB」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 値の名前（「ドキュメントの数」）。値の表の2列目の見出しにする。省いたときは「値」 */
  valueLabel?: string;
  /** 項目の名前の見出し（「フォルダ」）。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /** 値が1つもないときの文。データがまだないときと、絞り込みの結果が0件のときで書き分ける。省いたときは「まだデータがありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
  /**
   * 「表で見る」ボタンを出すか。省いたときは true。
   * false にすると、ボタンを出さず図だけを出し続ける。値の表は、見られない人のために sr-only で残したままにする（CHART-004）
   */
  tableToggle?: boolean;
  /**
   * 図の上の名前（label）と要点の説明（description）を見た目に出すか。省いたときは true。
   * false にすると見た目からは消すが、figure の aria-labelledby・aria-describedby へは結んだまま、sr-only で読み上げに残す（CHART-004）
   */
  title?: boolean;
}

const isValue = (value: number | null): value is number => typeof value === "number" && Number.isFinite(value);

// 項目の名前と値を、横の棒で並べる。多い順に並べて、どの項目が多いかを見せる（ランキング）。
// 名前と値は HTML の文字で書き、読み上げでも番号つきのリストとしてそのまま読める。棒は値の文字と同じことを言うので、読み上げから外す。
// 棒は、値がいちばん大きい項目を幅いっぱいにし、ほかの項目はその割合の長さにする。どの棒も左端（0）から伸ばす（docs/chart/axis.md の CHART-003）
export function BarList({ items, unit, valueLabel = "値", ...props }: BarListProps) {
  const labels = items.map(item => item.name);
  const series = [{ name: valueLabel, values: items.map(item => item.value) }];
  const max = Math.max(0, ...items.map(item => (isValue(item.value) ? item.value : 0)));
  const negative = items.some(item => isValue(item.value) && item.value < 0);

  useEffect(() => {
    if (negative) console.warn("BarList: 値は0以上にする。0より小さい値の棒は描かない。増減を見せるときは BarChart を使う");
  }, [negative]);

  return (
    <ChartFrame {...props} component="BarList" labels={labels} series={series} unit={unit} valueLabel={valueLabel} swatch={() => null}>
      {/* 項目どうしは M、項目の中の名前と棒は S（docs/components/bar-list.md の「間隔」） */}
      <ol className="space-y-4">
        {items.map((item, i) => {
          const value = item.value;
          const width = isValue(value) && value > 0 && max > 0 ? (value / max) * 100 : 0;
          return (
            <li key={i} className="space-y-2">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="min-w-0 break-words">{item.name}</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums">{formatValue(value, unit)}</span>
              </div>
              {/* 値のない項目と、0の項目は、棒を描かずに高さだけを残し、行の間隔をそろえる */}
              <div aria-hidden="true" className="h-3">
                {width > 0 && <div className="h-full bg-chart-1" style={{ width: `${width}%` }} />}
              </div>
            </li>
          );
        })}
      </ol>
    </ChartFrame>
  );
}
