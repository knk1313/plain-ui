"use client";

import { useEffect, useId } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { ChartLayout } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { Legend } from "../chart/Legend.js";
import { BarSwatch, MAX_SERIES, SeriesPattern, barPaint, safeId } from "../chart/series.js";
import { BAR_GAP } from "../chart/spacing.js";
import { ChartTooltipContent, usePointerPick } from "../chart/useChartHover.js";

/** 段階の横棒の1つの段階 */
export interface StackedBarItem {
  /** 段階の名前。凡例、ツールチップ、値の表の1列目に出す */
  name: string;
  /** 量。0以上にする。値のない段階は null にする */
  value: number | null;
}

export interface StackedBarProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「容量の半分を、動画が使っています。」のようにする */
  description: string;
  /**
   * 段階。左から、渡した順に並べる。部品は並べ替えない。5つまで（docs/chart/color.md の CHART-031）。
   * 足し合わせると全体になる量だけを渡す（docs/chart/drawing.md の CHART-030）
   */
  items: readonly StackedBarItem[];
  /** 量の単位（「件」「GB」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 量の名前（「使っている容量」）。値の表の列の見出しと、ツールチップに出す。省いたときは「値」 */
  valueLabel?: string;
  /** 段階の名前の列の見出し。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /** 値が1つもないときの文。省いたときは「まだデータがありません。」 */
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

// 棒の太さ（px）。ファネルの棒と同じにする。間隔ではなく形の値（docs/chart/size-and-spacing.md の「間隔」の表の外）
const BAR_HEIGHT = 24;

const RATIO_LABEL = "全体に対する割合";

const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

// 全体（値のある段階の和）に対する割合の文字（%）。小数第1位まで。
// 値のない段階は「値なし」、値はあるが全体が0で割合を考えられないときは「—」にする（docs/chart/reading.md の「値の書き方」）
function ratioText(value: number | null, total: number): string {
  if (!isValue(value)) return formatValue(null);
  return total > 0 ? formatValue(Math.round((value / total) * 1000) / 10, "%") : "—";
}

// 開発時の知らせ。段階が多すぎるとき（CHART-031）と、負の値を渡したとき（CHART-030）
function useStackedWarning(items: readonly StackedBarItem[]) {
  const tooMany = items.length > MAX_SERIES;
  const negative = items.some(item => isValue(item.value) && item.value < 0);
  useEffect(() => {
    if (tooMany) console.warn(`StackedBar: 段階は${MAX_SERIES}つまでにする。小さい段階は「その他」にまとめる（docs/chart/color.md の CHART-031）`);
  }, [tooMany]);
  useEffect(() => {
    if (negative) console.warn("StackedBar: 値は0以上にする。足し合わせて全体になる量だけを積み上げる（docs/chart/drawing.md の CHART-030）");
  }, [negative]);
}

// 全体を、段階ごとの割合で分けた1本の横棒（積み上げの横棒）。容量の内訳や、対応の状況ごとの件数のように、全体の中の割合を見せる。
// 段階は、渡した順に左から並べ、系列の色に加えて棒の模様で描き分ける（docs/chart/color.md の CHART-002）。
// 段階どうしは XS の隙間で区切る。凡例に、名前と全体に対する割合をいつも出す
export function StackedBar({ items, unit, valueLabel = "値", categoryLabel = "項目", ...props }: StackedBarProps) {
  useStackedWarning(items);
  const id = safeId(useId());
  const total = items.reduce((sum, item) => sum + (isValue(item.value) && item.value > 0 ? item.value : 0), 0);

  return (
    <ChartLayout
      {...props}
      component="StackedBar"
      seriesNames={items.map(item => item.name)}
      empty={!items.some(item => isValue(item.value))}
      height={BAR_HEIGHT}
      maxSeries={Infinity}
      swatch={i => <BarSwatch id={`${id}-legend-${i}`} index={i} />}
      // 棒の上に文字を書けないので、段階が1つでも、凡例に名前と割合を出す
      legend={
        <Legend
          items={items.map((item, i) => ({
            name: item.name,
            value: ratioText(item.value, total),
            swatch: <BarSwatch id={`${id}-legend-${i}`} index={i} />,
          }))}
        />
      }
      table={
        <Table>
          <caption className="sr-only">{props.label}</caption>
          <TableHead>
            <TableRow>
              <TableHeaderCell>{categoryLabel}</TableHeaderCell>
              <TableHeaderCell className="text-right">{valueLabel}</TableHeaderCell>
              <TableHeaderCell className="text-right">{RATIO_LABEL}</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item, i) => (
              <TableRow key={i}>
                <TableHeaderCell scope="row">{item.name}</TableHeaderCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(item.value, unit)}</TableCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{ratioText(item.value, total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    >
      {size => <StackedPlot id={id} items={items} total={total} unit={unit} valueLabel={valueLabel} width={size.width} />}
    </ChartLayout>
  );
}

interface StackedPlotProps {
  id: string;
  items: readonly StackedBarItem[];
  total: number;
  unit?: string;
  valueLabel: string;
  width: number;
}

function StackedPlot({ id, items, total, unit, valueLabel, width }: StackedPlotProps) {
  const patternId = (i: number) => `${id}-segment-${i}`;
  // 描く段階（0より大きい値）だけを並べる。隙間（XS）の分を幅から引き、残りを割合で分ける
  const drawn = items.map((item, index) => ({ item, index })).filter(({ item }) => isValue(item.value) && item.value > 0);
  const room = Math.max(0, width - BAR_GAP * Math.max(drawn.length - 1, 0));
  let x = 0;
  const segments = drawn.map(({ item, index }) => {
    const w = total > 0 ? ((item.value as number) / total) * room : 0;
    const segment = { index, x, width: w };
    x += w + BAR_GAP;
    return segment;
  });
  const hover = usePointerPick(px => segments.find(s => px >= s.x - BAR_GAP / 2 && px <= s.x + s.width + BAR_GAP / 2)?.index ?? null);
  const active = hover.index !== null ? items[hover.index] : undefined;

  return (
    <>
      <svg aria-hidden="true" width={width} height={BAR_HEIGHT} className="block overflow-visible">
        <defs>
          {items.map((_, i) => <SeriesPattern key={i} id={patternId(i)} index={i} />)}
        </defs>
        {segments.map(segment => {
          const paint = barPaint(patternId(segment.index), segment.index);
          // 模様の段階は、周りを系列の色の線（1.5px）で囲む。線が隣の隙間にはみ出さないように、線の太さの半分だけ内側に描く
          const inset = paint.fill ? 0.75 : 0;
          return (
            <rect
              key={segment.index}
              x={segment.x + inset}
              y={inset}
              width={Math.max(1, segment.width - inset * 2)}
              height={BAR_HEIGHT - inset * 2}
              fill={paint.fill}
              strokeWidth={paint.fill ? 1.5 : undefined}
              className={paint.className}
            />
          );
        })}
        {/* マウスを乗せている段階を、外側の線で示す */}
        {hover.index !== null &&
          segments
            .filter(segment => segment.index === hover.index)
            .map(segment => (
              <rect key="active" x={segment.x - 1} y={-1} width={segment.width + 2} height={BAR_HEIGHT + 2} fill="none" strokeWidth="2" className="stroke-foreground" />
            ))}
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={0} y={0} width={width} height={BAR_HEIGHT} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active && hover.index !== null && (
          <ChartTooltipContent
            label={active.name}
            rows={[
              { name: valueLabel, swatch: <BarSwatch id={`${id}-tooltip`} index={hover.index} />, value: formatValue(active.value, unit) },
              { name: RATIO_LABEL, value: ratioText(active.value, total) },
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
