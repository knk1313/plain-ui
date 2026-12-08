"use client";

import { useEffect, useId, useLayoutEffect, useState, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { Button } from "../button/Button.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { axisTitle, formatValue } from "./format.js";
import { Legend } from "./Legend.js";
import { hasValues } from "./scale.js";
import { MAX_SERIES } from "./series.js";
import type { ChartProps } from "./types.js";

export interface ChartFrameProps extends ChartProps {
  /** 部品の名前。開発時の知らせに使う */
  component: string;
  /** 系列の見本（凡例に出す） */
  swatch: (index: number) => ReactNode;
  /** 値の表で、系列を行に、項目を列にする（ヒートマップ）。省いたときは、項目を行に、系列を列にする */
  seriesAsRows?: boolean;
  /** 値の表で、系列の列の後ろに足す列（FunnelChart の「前の段階から進んだ割合」）。cells は labels と同じ順に、書いた文字で渡す。省いたときは足さない */
  extraColumns?: readonly { name: string; cells: readonly string[] }[];
  /** 値の軸を持つか。値を図の中に文字で書くグラフ（FunnelChart）は false にし、図の左上に値の軸の名前を出さない。省いたときは true */
  valueAxis?: boolean;
  /** 系列ごとの単位（値の表で使う）。系列で単位が違うグラフ（ComboChart）だけが渡す。省いたときは、どの系列も unit */
  seriesUnit?: (index: number) => string | undefined;
  /**
   * 左右の値の軸の名前。左右に軸を置くグラフ（ComboChart）だけが渡す。
   * 渡したときは valueLabel と unit から名前を作らず、左の名前を図の左上に、右の名前を図の右上に出す
   */
  axisTitles?: { left: string; right: string };
  /**
   * 図の中身。関数を渡すと、置いた場所の幅と図の高さを受け取って svg を描く。
   * 要素を渡すと、値の軸を持たず、高さが中身で決まる図（棒リスト）として、幅を測らず、高さを決めず、凡例と値の軸の名前も出さずにそのまま描く（系列は1つにする）
   */
  children: ((size: { width: number; height: number }) => ReactNode) | ReactNode;
  /** 系列の凡例の代わりに出す凡例。渡したときは、系列の数によらず図の上に出す（ヒートマップの段の凡例） */
  legend?: ReactNode;
  /** 系列の数の上限。超えたら開発時に知らせる。省いたときは5（CHART-008） */
  maxSeries?: number;
  /**
   * 値の表に出す行の数の上限。行は seriesAsRows なら系列、省いたときは項目にする。
   * 超えたときは、新しいほうから残して古い行を省き、表の下に「直近n件を表示」と書く。図（children）には使わない
   */
  tableRowLimit?: number;
}

// 置いた場所の幅を測る。幅が変わったら測り直す。描く前（サーバーでの描画）は0を返し、図を描かない
function useWidth(node: HTMLElement | null): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!node) return;
    setWidth(node.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(entries => setWidth(entries[0]?.contentRect.width ?? node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return width;
}

// 値の表を、横にスクロールするほど幅が足りないときだけ、キーボードでスクロールできるようにする。
// 収まっているときは、Tab の止まる所もランドマークも増やさない。表の幅（scrollWidth）は、中身が変わっても測り直す
function ScrollableTable({ label, children }: { label: string; children: ReactNode }) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  useLayoutEffect(() => {
    if (!node) return;
    const measure = () => setOverflowing(node.scrollWidth > node.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    // 中の表の幅が変わったときも測る
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [node]);
  return (
    <div
      ref={setNode}
      {...(overflowing ? { role: "region", "aria-label": `${label}の値の表`, tabIndex: 0 } : {})}
      className="overflow-x-auto rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </div>
  );
}

// 系列が多すぎるときに、開発時に1回だけ知らせる
function useSeriesWarning(component: string, count: number, maxSeries: number) {
  const tooMany = count > maxSeries;
  useEffect(() => {
    if (tooMany) console.warn(`${component}: 系列は${MAX_SERIES}つまでにする。6つ以上は系列を分けるか、表で示す（docs/chart/color.md の CHART-008）`);
  }, [component, tooMany]);
}

// 値の数が項目の数と合わないときに、開発時に1回だけ知らせる
function useValuesWarning(component: string, labels: readonly string[], series: ChartProps["series"]) {
  const mismatch = series.find(s => s.values.length !== labels.length)?.name;
  useEffect(() => {
    if (mismatch !== undefined) console.warn(`${component}: 系列「${mismatch}」の values の数を、labels の数と同じにする`);
  }, [component, mismatch]);
}

// 行の数の上限を適用した、表示する行の添え字（新しいほうから残す）と、省いた行があるかを返す
function tableRows(total: number, limit: number | undefined): { first: number; shown: number } {
  const shown = limit !== undefined ? Math.min(total, Math.max(0, limit)) : total;
  return { first: total - shown, shown };
}

// 項目の軸を持つグラフ（棒、折れ線）の枠。値の表と、値があるかどうかを、項目（labels）と系列（series）から作る
export function ChartFrame({
  labels,
  series,
  unit,
  valueLabel,
  categoryLabel = "項目",
  extraColumns = [],
  valueAxis = true,
  seriesUnit = () => unit,
  axisTitles,
  seriesAsRows = false,
  tableRowLimit,
  ...rest
}: ChartFrameProps) {
  useValuesWarning(rest.component, labels, series);
  const { first, shown } = tableRows(seriesAsRows ? series.length : labels.length, tableRowLimit);
  return (
    <ChartLayout
      {...rest}
      seriesNames={series.map(s => s.name)}
      empty={!hasValues(labels, series)}
      valueTitle={valueAxis ? axisTitle(valueLabel, unit) : undefined}
      axisTitles={axisTitles}
      table={
        <>
          <Table>
            <caption className="sr-only">{rest.label}</caption>
            {seriesAsRows ? (
              <>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{categoryLabel}</TableHeaderCell>
                    {labels.map((name, i) => (
                      <TableHeaderCell key={i} className="text-right">{name}</TableHeaderCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {series.slice(first).map((s, i) => (
                    <TableRow key={first + i}>
                      <TableHeaderCell scope="row">{s.name}</TableHeaderCell>
                      {labels.map((_, col) => (
                        <TableCell key={col} className="whitespace-nowrap text-right tabular-nums">{formatValue(s.values[col] ?? null, seriesUnit(first + i))}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </>
            ) : (
              <>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>{categoryLabel}</TableHeaderCell>
                    {series.map((s, i) => (
                      <TableHeaderCell key={i} className="text-right">{s.name}</TableHeaderCell>
                    ))}
                    {extraColumns.map((column, i) => (
                      <TableHeaderCell key={`extra-${i}`} className="text-right">{column.name}</TableHeaderCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {labels.slice(first).map((name, i) => {
                    const row = first + i;
                    return (
                      <TableRow key={row}>
                        <TableHeaderCell scope="row">{name}</TableHeaderCell>
                        {series.map((s, col) => (
                          <TableCell key={col} className="whitespace-nowrap text-right tabular-nums">{formatValue(s.values[row] ?? null, seriesUnit(col))}</TableCell>
                        ))}
                        {extraColumns.map((column, col) => (
                          <TableCell key={`extra-${col}`} className="whitespace-nowrap text-right tabular-nums">{column.cells[row] ?? ""}</TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </>
            )}
          </Table>
          {first > 0 && <p className="text-xs text-muted-foreground">{`直近${shown}件を表示`}</p>}
        </>
      }
    />
  );
}

export interface ChartLayoutProps {
  /** 部品の名前。開発時の知らせに使う */
  component: string;
  label: string;
  description: string;
  /** 系列の名前（凡例に出す） */
  seriesNames: readonly string[];
  /** 値が1つもないか。true なら、図の代わりに emptyMessage を出す */
  empty: boolean;
  /** 「表で見る」で切り替える値の表。caption に名前（label）を入れる */
  table: ReactNode;
  /** 縦の値の軸の名前（図の左上に出す） */
  valueTitle?: string;
  /** 左右の値の軸の名前。渡したときは valueTitle の代わりに、左の名前を図の左上に、右の名前を図の右上に出す（ComboChart） */
  axisTitles?: { left: string; right: string };
  /** 横の値の軸の名前（図の右下に出す）。横の軸も値の軸のグラフ（散布図）だけで使う */
  horizontalValueTitle?: string;
  emptyMessage?: string;
  height?: number;
  className?: string;
  /** 系列の見本（凡例に出す） */
  swatch: (index: number) => ReactNode;
  /**
   * 図の中身。関数を渡すと、置いた場所の幅と図の高さを受け取って svg を描く。
   * 要素を渡すと、値の軸を持たず、高さが中身で決まる図（棒リスト）として、幅を測らず、高さを決めず、凡例と値の軸の名前も出さずにそのまま描く（系列は1つにする）
   */
  children: ((size: { width: number; height: number }) => ReactNode) | ReactNode;
  /** 系列の凡例の代わりに出す凡例。渡したときは、系列の数によらず図の上に出す（ヒートマップの段の凡例） */
  legend?: ReactNode;
  /** 系列の数の上限。超えたら開発時に知らせる。省いたときは5（CHART-008） */
  maxSeries?: number;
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

// グラフの枠。名前、要点の説明、表への切り替え、凡例、値の軸の名前、図、値の表、値がないときの文を受け持つ。
// 値の表の中身は、グラフの種類ごとに作って渡す。
// 幅は置いた場所に合わせ、高さは height で決める（docs/chart/size-and-spacing.md の「枠と大きさ」）。間隔は docs/chart/size-and-spacing.md の「間隔」の表に従う
export function ChartLayout({
  component,
  label,
  description,
  seriesNames,
  empty,
  table,
  valueTitle,
  axisTitles,
  horizontalValueTitle,
  emptyMessage = "まだデータがありません。",
  height = 240,
  className,
  swatch,
  children,
  legend,
  maxSeries = MAX_SERIES,
  tableToggle = true,
  title = true,
}: ChartLayoutProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const [showTable, setShowTable] = useState(false);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const width = useWidth(node);
  useSeriesWarning(component, seriesNames.length, maxSeries);
  // ボタンを出さないときは、図を見られない人のために値の表を sr-only で出し続ける。
  // ボタンを出すときは、今までどおり showTable で図と表を切り替える
  const showTableAlways = !empty && !tableToggle;

  const plot =
    // 文が折り返しても枠からはみ出さないように、高さは最小の高さにする
    empty ? (
      <div style={{ minHeight: height }} className="flex items-center justify-center rounded-md bg-muted px-4 text-center text-sm text-muted-foreground">
        <p>{emptyMessage}</p>
      </div>
    ) : typeof children !== "function" ? (
      children
    ) : (
      <div className="space-y-4">
        {legend ?? (seriesNames.length > 1 && <Legend items={seriesNames.map((name, i) => ({ name, swatch: swatch(i) }))} />)}
        {/* 値の軸の名前は、描く領域の一部として S で近づける。凡例は M で離す（docs/chart/size-and-spacing.md の「間隔」） */}
        <div className="space-y-2">
          {axisTitles ? (
            // 左右の軸の名前は、それぞれの軸の上に置く。並ばない幅では折り返し、右の名前は右端にそろえる
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <p>{axisTitles.left}</p>
              <p className="ml-auto text-right">{axisTitles.right}</p>
            </div>
          ) : (
            valueTitle && <p className="text-xs text-muted-foreground">{valueTitle}</p>
          )}
          <div ref={setNode} style={{ height }} className="w-full">
            {width > 0 && children({ width, height })}
          </div>
          {horizontalValueTitle && <p className="text-right text-xs text-muted-foreground">{horizontalValueTitle}</p>}
        </div>
      </div>
    );

  return (
    <figure aria-labelledby={labelId} aria-describedby={descriptionId} className={cn("min-w-0 space-y-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-2">
          <p id={labelId} className={cn("font-medium", !title && "sr-only")}>{label}</p>
          <p id={descriptionId} className={cn("text-sm text-muted-foreground", !title && "sr-only")}>{description}</p>
        </div>
        {!empty && tableToggle && (
          <Button size="sm" onClick={() => setShowTable(v => !v)}>
            {showTable ? "グラフで見る" : "表で見る"}
          </Button>
        )}
      </div>
      {showTableAlways ? (
        <>
          {plot}
          <div className="sr-only">{table}</div>
        </>
      ) : !empty && showTable ? (
        // 幅が狭くて横にスクロールするときだけ、キーボードでも動かせるように、フォーカスできるようにする
        <ScrollableTable label={label}>{table}</ScrollableTable>
      ) : (
        plot
      )}
    </figure>
  );
}
