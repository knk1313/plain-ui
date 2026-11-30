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
  /** 図の中身。置いた場所の幅と、図の高さを受け取って svg を描く */
  children: (size: { width: number; height: number }) => ReactNode;
  /** 系列の凡例の代わりに出す凡例。渡したときは、系列の数によらず図の上に出す（ヒートマップの段の凡例） */
  legend?: ReactNode;
  /** 系列の数の上限。超えたら開発時に知らせる。省いたときは5（CHART-008） */
  maxSeries?: number;
  /** 値の表で、系列を行に、項目を列にする。省いたときは、項目を行に、系列を列にする */
  seriesAsRows?: boolean;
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

// 系列が多すぎるときと、値の数が項目の数と合わないときに、開発時に1回だけ知らせる
function useDataWarning(component: string, labels: readonly string[], series: ChartProps["series"], maxSeries: number) {
  const tooMany = series.length > maxSeries;
  const mismatch = series.find(s => s.values.length !== labels.length)?.name;
  useEffect(() => {
    if (tooMany) console.warn(`${component}: 系列は${MAX_SERIES}つまでにする。6つ以上は系列を分けるか、表で示す（docs/chart.md の CHART-008）`);
  }, [component, tooMany]);
  useEffect(() => {
    if (mismatch !== undefined) console.warn(`${component}: 系列「${mismatch}」の values の数を、labels の数と同じにする`);
  }, [component, mismatch]);
}

// グラフの枠。名前、要点の説明、表への切り替え、凡例、値の軸の名前、図、値の表、値がないときの文を受け持つ。
// 幅は置いた場所に合わせ、高さは height で決める（docs/chart.md の「枠と大きさ」）。間隔は docs/chart.md の「間隔」の表に従う
export function ChartFrame({
  component,
  label,
  description,
  labels,
  series,
  unit,
  valueLabel,
  categoryLabel = "項目",
  emptyMessage = "まだデータがありません。",
  height = 240,
  className,
  swatch,
  children,
  legend,
  maxSeries = MAX_SERIES,
  seriesAsRows = false,
}: ChartFrameProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const [showTable, setShowTable] = useState(false);
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const width = useWidth(node);
  useDataWarning(component, labels, series, maxSeries);

  const empty = !hasValues(labels, series);
  const title = axisTitle(valueLabel, unit);

  return (
    <figure aria-labelledby={labelId} aria-describedby={descriptionId} className={cn("min-w-0 space-y-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-2">
          <p id={labelId} className="font-medium">{label}</p>
          <p id={descriptionId} className="text-sm text-muted-foreground">{description}</p>
        </div>
        {!empty && (
          <Button size="sm" onClick={() => setShowTable(v => !v)}>
            {showTable ? "グラフで見る" : "表で見る"}
          </Button>
        )}
      </div>
      {empty ? (
        <div style={{ height }} className="flex items-center justify-center rounded-md bg-muted px-4 text-center text-sm text-muted-foreground">
          <p>{emptyMessage}</p>
        </div>
      ) : showTable ? (
        <div className="overflow-x-auto">
          <Table>
            <caption className="sr-only">{label}</caption>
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
                  {series.map((s, i) => (
                    <TableRow key={i}>
                      <TableHeaderCell scope="row">{s.name}</TableHeaderCell>
                      {labels.map((_, col) => (
                        <TableCell key={col} className="whitespace-nowrap text-right tabular-nums">{formatValue(s.values[col] ?? null, unit)}</TableCell>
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
                  </TableRow>
                </TableHead>
                <TableBody>
                  {labels.map((name, row) => (
                    <TableRow key={row}>
                      <TableHeaderCell scope="row">{name}</TableHeaderCell>
                      {series.map((s, i) => (
                        <TableCell key={i} className="whitespace-nowrap text-right tabular-nums">{formatValue(s.values[row] ?? null, unit)}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </>
            )}
          </Table>
        </div>
      ) : (
        <div className="space-y-4">
          {legend ?? (series.length > 1 && <Legend items={series.map((s, i) => ({ name: s.name, swatch: swatch(i) }))} />)}
          {/* 値の軸の名前は、描く領域の一部として S で近づける。凡例は M で離す（docs/chart.md の「間隔」） */}
          <div className="space-y-2">
            {title && <p className="text-xs text-muted-foreground">{title}</p>}
            <div ref={setNode} style={{ height }} className="w-full">
              {width > 0 && children({ width, height })}
            </div>
          </div>
        </div>
      )}
    </figure>
  );
}
