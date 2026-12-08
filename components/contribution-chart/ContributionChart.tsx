"use client";

import { useEffect } from "react";
import { addDays, formatDate, formatDateRange, formatWeekday, startOfDay, weekDays, type WeekStart } from "../../lib/date.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import type { PlotArea } from "../chart/Axis.js";
import { ChartLayout } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { axisTitle, formatValue } from "../chart/format.js";
import { HeatmapLegend, HeatmapSwatch, STEP_FILL, heatmapStepOf, heatmapSteps, isValue } from "../chart/heatmap.js";
import { AXIS_FONT_SIZE, textWidth } from "../chart/scale.js";
import { CELL_GAP, LABEL_GAP } from "../chart/spacing.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

export interface ContributionChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「10月から、平日はほぼ毎日更新しています。」のようにする */
  description: string;
  /** 最初の日。values の1つ目の値の日にする。時刻は見ない */
  start: Date;
  /**
   * 日ごとの値。start から1日ずつ、抜けなく並べる。記録していない日は null にし、0 で埋めない（docs/chart/drawing.md の CHART-027）。
   * 範囲の外の日（start より前、最後の値より後）は渡さない
   */
  values: ReadonlyArray<number | null>;
  /** 値の単位（「件」「回」）。値の表とツールチップでは値に付け、凡例では付けない */
  unit?: string;
  /** 値の名前（「更新の数」）。単位があれば「更新の数（件）」の形で、凡例の下、図の左上に出す。ツールチップの行の名前にもする。省いたときは「値」 */
  valueLabel?: string;
  /** 週の始まりの曜日。0 が日曜、1 が月曜。省いたときは日曜（Calendar と同じ）。アプリの中で混ぜない */
  weekStartsOn?: WeekStart;
  /** 値が1つもないときの文。省いたときは「まだデータがありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
  /**
   * 段の幅を整数にするか。省いたときは false（今までどおりの5段）。
   * true にすると、最大値が5に満たないときは段の数を最大値+1に減らし、幅はいつも1にする（例：最大2なら「0」「1」「2」の3段）。
   * 会話の件数のように、値が整数だけを取るときに指定する
   */
  integer?: boolean;
  /** 値の表に出す行（週）の数の上限。超えたときは、新しい週から残し、表の下に「直近n件を表示」と書く */
  tableRowLimit?: number;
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

// セルの大きさ（px）。間隔ではなく形の値（docs/chart/size-and-spacing.md の「間隔」の表の外）。
// 幅で変えず、収まらない週は古いほうから省く（省いた日は、値の表で読む）
const CELL_SIZE = 12;
// 週の列の間隔：セルと、セルどうしの間（XS）
const PITCH = CELL_SIZE + CELL_GAP;
// 7つの曜日の行の高さ
const GRID_HEIGHT = 7 * CELL_SIZE + 6 * CELL_GAP;
// 図の高さ：曜日の行、月の名前の行、表示している期間の行。行どうしの間は S
const PLOT_HEIGHT = GRID_HEIGHT + (LABEL_GAP + AXIS_FONT_SIZE) * 2;

/** 日ごとの値を、週を列、曜日を行にしたマスに置いたときの並び */
interface Layout {
  /** 最初の日の、週の中の位置（0〜6）。それより前のマスは範囲の外 */
  offset: number;
  /** 週の数 */
  weeks: number;
  /** 週の n 番目の列の、row 番目の行の日の番号（values の添え字）。範囲の外なら null */
  dayAt: (week: number, row: number) => number | null;
  /** n 番目の週の始まりの日 */
  weekStart: (week: number) => Date;
}

function layoutDays(start: Date, count: number, weekStartsOn: WeekStart): Layout {
  const first = startOfDay(start);
  const offset = (first.getDay() - weekStartsOn + 7) % 7;
  const weeks = Math.ceil((offset + count) / 7);
  return {
    offset,
    weeks,
    dayAt: (week, row) => {
      const day = week * 7 + row - offset;
      return day >= 0 && day < count ? day : null;
    },
    weekStart: week => addDays(first, week * 7 - offset),
  };
}

// 開発時の知らせ。正と負のある値は、薄い〜濃いの1方向の段では読み違える（docs/chart/drawing.md の CHART-021）
function useNegativeWarning(values: ReadonlyArray<number | null>) {
  const negative = values.some(v => isValue(v) && v < 0);
  useEffect(() => {
    if (negative) console.warn("ContributionChart: 負の値は描けない。増減のように正と負のある値は、棒グラフか表で示す（docs/chart/drawing.md の CHART-021）");
  }, [negative]);
}

// 日ごとの量を、週を列、曜日を行にしたカレンダーの形のマスで示す（貢献の記録）。
// マスは HeatmapChart と同じ5つの段（heatmap-1〜heatmap-5）で塗り、凡例に段と値の範囲を出す。
// マスは小さく値を書けないので、ツールチップと値の表で同じ値を読めるようにする（docs/chart/color.md の CHART-020）
export function ContributionChart({
  start,
  values,
  unit,
  valueLabel = "値",
  weekStartsOn = 0,
  integer = false,
  tableRowLimit,
  ...props
}: ContributionChartProps) {
  useNegativeWarning(values);
  const layout = layoutDays(start, values.length, weekStartsOn);
  const { size: stepSize, count: stepCount } = heatmapSteps(Math.max(0, ...values.filter(isValue)), integer);
  const hasNull = values.some(v => !isValue(v));
  const days = weekDays(weekStartsOn).map(formatWeekday);
  // 表の行（週）の数の上限。超えたときは、新しい週（配列の後ろ）から残す（図の側で古い週を省くときと同じ向き）
  const shownWeeks = tableRowLimit !== undefined ? Math.min(layout.weeks, Math.max(0, tableRowLimit)) : layout.weeks;
  const firstTableWeek = layout.weeks - shownWeeks;

  return (
    <ChartLayout
      {...props}
      component="ContributionChart"
      seriesNames={[]}
      empty={!values.some(isValue)}
      valueTitle={axisTitle(valueLabel, unit)}
      height={PLOT_HEIGHT}
      swatch={() => null}
      legend={<HeatmapLegend stepSize={stepSize} stepCount={stepCount} hasNull={hasNull} />}
      table={
        // 図と同じ向き（週を列）にすると、1年で53列になり横に長くなりすぎるので、週を行、曜日を列にする
        <>
          <Table>
            <caption className="sr-only">{props.label}</caption>
            <TableHead>
              <TableRow>
                <TableHeaderCell>週</TableHeaderCell>
                {days.map((day, i) => (
                  <TableHeaderCell key={i} className="text-right">{day.long}</TableHeaderCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {Array.from({ length: shownWeeks }, (_, i) => {
                const week = firstTableWeek + i;
                return (
                  <TableRow key={week}>
                    <TableHeaderCell scope="row">{`${formatDate(layout.weekStart(week))}〜`}</TableHeaderCell>
                    {days.map((_, row) => {
                      const day = layout.dayAt(week, row);
                      // 範囲の外の日は、値の当てはまらないセルなので「—」と書く。記録していない日（null）は「値なし」と書き、2つを混ぜない
                      return (
                        <TableCell key={row} className="whitespace-nowrap text-right tabular-nums">
                          {day === null ? "—" : formatValue(values[day] ?? null, unit)}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {firstTableWeek > 0 && <p className="text-xs text-muted-foreground">{`直近${shownWeeks}週を表示`}</p>}
        </>
      }
    >
      {size => (
        <ContributionPlot
          start={start}
          values={values}
          unit={unit}
          valueLabel={valueLabel}
          layout={layout}
          stepSize={stepSize}
          stepCount={stepCount}
          dayNames={days.map(day => day.narrow)}
          width={size.width}
        />
      )}
    </ChartLayout>
  );
}

interface ContributionPlotProps {
  start: Date;
  values: ReadonlyArray<number | null>;
  unit?: string;
  valueLabel: string;
  layout: Layout;
  stepSize: number;
  stepCount: number;
  dayNames: readonly string[];
  width: number;
}

function ContributionPlot({ start, values, unit, valueLabel, layout, stepSize, stepCount, dayNames, width }: ContributionPlotProps) {
  // 曜日の名前の幅（1文字）と、描く領域の間（S）
  const left = Math.ceil(Math.max(...dayNames.map(name => textWidth(name)))) + LABEL_GAP;
  // 幅に収まる週の数。収まらない週は、古いほうから省き、新しい週を残す
  const fits = Math.max(1, Math.floor((width - left + CELL_GAP) / PITCH));
  const shown = Math.min(layout.weeks, fits);
  const firstWeek = layout.weeks - shown;
  const cellX = (col: number) => left + col * PITCH;
  const cellY = (row: number) => row * PITCH;
  // マウスの位置の判定は、セルを隣との間の半分ずつ外へ広げた帯で等分する
  const bands: PlotArea = { left: left - CELL_GAP / 2, top: -CELL_GAP / 2, width: shown * PITCH, height: 7 * PITCH };
  const hover = useChartHover(bands, shown, "x", 7);
  const activeDay = hover.index !== null && hover.row !== null ? layout.dayAt(firstWeek + hover.index, hover.row) : null;
  const dateOf = (day: number) => addDays(startOfDay(start), day);

  // 月の名前は、その月の1日を含む週の列の左端にそろえて書く。最初の列には、その列の最初の日の月を書く。
  // 前の名前と S より近づくときと、図の右端からはみ出すときは書かない（最初の列の名前とだけ重なるときは、最初の列の名前を消す）。1月だけは年を付けて、年の変わり目を示す
  const months: { x: number; text: string }[] = [];
  let lastEnd = -Infinity;
  for (let col = 0; col < shown; col++) {
    let firstInColumn = true;
    for (let row = 0; row < 7; row++) {
      const day = layout.dayAt(firstWeek + col, row);
      if (day === null) continue;
      const date = dateOf(day);
      const isFirst = col === 0 && firstInColumn;
      firstInColumn = false;
      if (date.getDate() !== 1 && !isFirst) continue;
      const text = date.getMonth() === 0 ? `${date.getFullYear()}年1月` : `${date.getMonth() + 1}月`;
      const x = cellX(col);
      // 図の右端からはみ出す名前は書かない（その月は、表示している期間と値の表で読める。docs/chart/size-and-spacing.md の「間隔」）
      if (x + textWidth(text) > width) continue;
      // 最初の列の名前とだけ重なるときは、最初の列の名前を消し、月の1日の名前を残す
      if (x < lastEnd + LABEL_GAP && !(months.length === 1 && months[0]?.x === cellX(0) && !isFirst)) continue;
      if (x < lastEnd + LABEL_GAP) months.pop();
      months.push({ x, text });
      lastEnd = x + textWidth(text);
    }
  }

  // 表示している期間。省いた週があるときは「を表示」と添え、すべての日ではないことを示す（すべての日は値の表で読む）。
  // 320pxの幅でも1行に収まる長さにする
  const firstShown = Math.max(0, firstWeek * 7 - layout.offset);
  const range = formatDateRange(dateOf(firstShown), dateOf(values.length - 1));
  const caption = firstWeek > 0 ? `${range}を表示` : range;

  return (
    <>
      <svg aria-hidden="true" width={width} height={PLOT_HEIGHT} className="block overflow-visible">
        {/* 曜日の名前は、上下の名前どうしが S 以上離れるように、1つおきに書く */}
        {dayNames.map((name, row) =>
          row % 2 === 1 ? (
            <text key={row} x={left - LABEL_GAP} y={cellY(row) + CELL_SIZE / 2} textAnchor="end" dominantBaseline="central" className="fill-muted-foreground text-xs">
              {name}
            </text>
          ) : null,
        )}
        {Array.from({ length: shown }, (_, col) =>
          Array.from({ length: 7 }, (_, row) => {
            const day = layout.dayAt(firstWeek + col, row);
            // 範囲の外の日は描かない。0 の日と混ぜない
            if (day === null) return null;
            const value = values[day];
            const x = cellX(col);
            const y = cellY(row);
            // 記録していない日は塗らずに、枠だけを描く（凡例の「値なし」の見本と同じ形）
            if (!isValue(value)) {
              return <rect key={`${col}-${row}`} x={x + 0.5} y={y + 0.5} width={CELL_SIZE - 1} height={CELL_SIZE - 1} fill="none" strokeWidth="1" className="stroke-muted-foreground" />;
            }
            return <rect key={`${col}-${row}`} x={x} y={y} width={CELL_SIZE} height={CELL_SIZE} className={STEP_FILL[heatmapStepOf(value, stepSize, stepCount)]} />;
          }),
        )}
        {/* マウスを乗せている日を、外側の線で示す。線はセルの間（XS）に描き、セルの面に重ねない */}
        {activeDay !== null && hover.index !== null && hover.row !== null && (
          <rect
            x={cellX(hover.index) - 1}
            y={cellY(hover.row) - 1}
            width={CELL_SIZE + 2}
            height={CELL_SIZE + 2}
            fill="none"
            strokeWidth="2"
            className="stroke-foreground"
          />
        )}
        {months.map((month, i) => (
          <text key={i} x={month.x} y={GRID_HEIGHT + LABEL_GAP} dominantBaseline="hanging" className="fill-muted-foreground text-xs">
            {month.text}
          </text>
        ))}
        <text x={left} y={GRID_HEIGHT + (LABEL_GAP + AXIS_FONT_SIZE) + LABEL_GAP} dominantBaseline="hanging" className="fill-muted-foreground text-xs">
          {caption}
        </text>
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={bands.left} y={0} width={bands.width} height={GRID_HEIGHT} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={activeDay !== null ? hover.position : null} onDismiss={hover.dismiss}>
        {activeDay !== null && (
          <ChartTooltipContent
            label={`${formatDate(dateOf(activeDay))}（${formatWeekday(dateOf(activeDay)).narrow}）`}
            rows={[
              {
                name: valueLabel,
                swatch: <HeatmapSwatch step={isValue(values[activeDay]) ? heatmapStepOf(values[activeDay] as number, stepSize, stepCount) : null} />,
                value: formatValue(values[activeDay] ?? null, unit),
              },
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
