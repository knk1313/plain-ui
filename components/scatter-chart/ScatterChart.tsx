"use client";

import { useCallback, useState, type PointerEvent } from "react";
import { HorizontalValueAxis, ValueAxis, layoutScatterPlot } from "../chart/Axis.js";
import { ChartLayout } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { axisTitle, formatValue } from "../chart/format.js";
import { PointSwatch, SeriesMarker } from "../chart/series.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";

/** 散布図の1つの点。横の値（x）と縦の値（y）の組に、名前を付ける。値のないときは null にする */
export interface ScatterPoint {
  /** 点の名前（「東京店」など）。ツールチップと、値の表の1列目に出す */
  label: string;
  x: number | null;
  y: number | null;
}

/** 散布図の1つの系列 */
export interface ScatterSeries {
  /** 系列の名前。凡例、ツールチップ、値の表に出す */
  name: string;
  points: readonly ScatterPoint[];
}

export interface ScatterChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「売り場が広い店ほど、売上が多い傾向があります。」のようにする */
  description: string;
  /** 系列。5つまで */
  series: readonly ScatterSeries[];
  /** 横の値の軸の名前（「売り場の広さ」）。単位があれば、後ろに括弧で付けて図の右下に出す */
  xLabel?: string;
  /** 横の値の単位（「m²」「件」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  xUnit?: string;
  /** 縦の値の軸の名前（「売上」）。単位があれば、後ろに括弧で付けて図の左上に出す */
  yLabel?: string;
  /** 縦の値の単位 */
  yUnit?: string;
  /** 点の名前の列の見出し（「店舗」）。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /** 値が1つもないときの文。データがまだないときと、絞り込みの結果が0件のときで書き分ける。省いたときは「まだデータがありません。」 */
  emptyMessage?: string;
  /** 図の高さ（px）。省いたときは240。幅は、置いた場所の幅に合わせる */
  height?: number;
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

const isValue = (v: number | null): v is number => typeof v === "number" && Number.isFinite(v);

// 2つの値の関係を、点の位置で示す。横と縦の両方を値の軸にし、どちらも 0 から始める（docs/chart/axis.md の CHART-003）。
// 系列は、色に加えて印の形で描き分ける（CHART-002）。点は中を半透明に塗り、重なった点を隠さない（CHART-018）。
// 点を線でつながない（CHART-019）
export function ScatterChart({ series, xLabel, xUnit, yLabel, yUnit, categoryLabel = "項目", ...rest }: ScatterChartProps) {
  const xName = xLabel ?? "横の値";
  const yName = yLabel ?? "縦の値";
  const multiple = series.length > 1;
  const empty = !series.some(s => s.points.some(p => isValue(p.x) && isValue(p.y)));

  return (
    <ChartLayout
      {...rest}
      component="ScatterChart"
      seriesNames={series.map(s => s.name)}
      empty={empty}
      valueTitle={axisTitle(yLabel, yUnit)}
      horizontalValueTitle={axisTitle(xLabel, xUnit)}
      swatch={i => <PointSwatch index={i} />}
      table={
        <Table>
          <caption className="sr-only">{rest.label}</caption>
          <TableHead>
            <TableRow>
              <TableHeaderCell>{categoryLabel}</TableHeaderCell>
              {multiple && <TableHeaderCell>系列</TableHeaderCell>}
              <TableHeaderCell className="text-right">{xName}</TableHeaderCell>
              <TableHeaderCell className="text-right">{yName}</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {series.flatMap((s, i) =>
              s.points.map((p, j) => (
                <TableRow key={`${i}-${j}`}>
                  <TableHeaderCell scope="row">{p.label}</TableHeaderCell>
                  {multiple && <TableCell>{s.name}</TableCell>}
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(p.x, xUnit)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(p.y, yUnit)}</TableCell>
                </TableRow>
              )),
            )}
          </TableBody>
        </Table>
      }
    >
      {size => <ScatterPlot series={series} xName={xName} yName={yName} xUnit={xUnit} yUnit={yUnit} multiple={multiple} {...size} />}
    </ChartLayout>
  );
}

// マウスから、この距離（px）までにある点を、乗せている点とする。点の印の大きさ（8px）の2倍にする
const HIT_RADIUS = 16;

interface PlottedPoint {
  series: number;
  point: ScatterPoint;
  x: number;
  y: number;
}

interface ScatterPlotProps {
  series: readonly ScatterSeries[];
  xName: string;
  yName: string;
  xUnit?: string;
  yUnit?: string;
  multiple: boolean;
  width: number;
  height: number;
}

function range(values: number[]): [number, number] {
  return values.length === 0 ? [0, 0] : [Math.min(...values), Math.max(...values)];
}

function ScatterPlot({ series, xName, yName, xUnit, yUnit, multiple, width, height }: ScatterPlotProps) {
  const drawable = series.flatMap((s, i) => s.points.filter(p => isValue(p.x) && isValue(p.y)).map(point => ({ series: i, point })));
  const { plot, xScale, yScale } = layoutScatterPlot(
    range(drawable.map(d => d.point.x as number)),
    range(drawable.map(d => d.point.y as number)),
    width,
    height,
  );
  const points: PlottedPoint[] = drawable.map(d => ({ ...d, x: xScale.x(d.point.x as number), y: yScale.y(d.point.y as number) }));
  const hover = usePointHover(points);
  const active = hover.index === null ? null : points[hover.index];

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        <ValueAxis plot={plot} scale={yScale} />
        <HorizontalValueAxis plot={plot} scale={xScale} />
        {/* 系列の順に重ねる。中を半透明に塗るので、重なった点も輪郭が見える */}
        {points.map((p, k) => (
          <SeriesMarker key={k} index={p.series} x={p.x} y={p.y} paint="translucent" />
        ))}
        {/* マウスを乗せている点を、大きな塗りつぶしの印で、いちばん上に描く */}
        {active && <SeriesMarker index={active.series} x={active.x} y={active.y} size={10} />}
        {/* マウスの位置を受け取る、透明な受け皿。描く領域の端の点にも乗せられるように、HIT_RADIUS だけ外へ広げる */}
        <rect
          x={plot.left - HIT_RADIUS}
          y={plot.top - HIT_RADIUS}
          width={plot.width + HIT_RADIUS * 2}
          height={plot.height + HIT_RADIUS * 2}
          fill="transparent"
          {...hover.handlers}
        />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active && (
          // 項目の名前と行を XS、見本と系列の名前を S、名前と値を M にする（docs/chart/size-and-spacing.md の「間隔」）
          <div className="space-y-1">
            <p className="font-medium">{active.point.label}</p>
            <ul className="space-y-1">
              {multiple && (
                <li className="flex items-center gap-2">
                  <PointSwatch index={active.series} />
                  <span className="min-w-0 text-trim">{series[active.series]?.name}</span>
                </li>
              )}
              {[
                { name: xName, value: formatValue(active.point.x, xUnit) },
                { name: yName, value: formatValue(active.point.y, yUnit) },
              ].map(row => (
                // 見本のない行も、見本のある行（size-4）と同じ高さにし、行どうしの間をそろえる
                <li key={row.name} className="flex min-h-4 items-center gap-4">
                  <span className="min-w-0 flex-1 text-trim">{row.name}</span>
                  <span className="whitespace-nowrap text-trim tabular-nums">{row.value}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </ChartTooltip>
    </>
  );
}

// マウスの位置から、いちばん近い点を決める。HIT_RADIUS より遠ければ、どの点にも乗せていないとする。
// タッチでは出さない（useChartHover とそろえる）。タッチの画面では、値の表で値を読む
function usePointHover(points: readonly PlottedPoint[]) {
  const [state, setState] = useState<{ index: number; position: { x: number; y: number } } | null>(null);
  const dismiss = useCallback(() => setState(null), []);

  function onPointerMove(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const mx = e.clientX - box.left;
    const my = e.clientY - box.top;
    let index: number | null = null;
    let best = HIT_RADIUS;
    for (let k = 0; k < points.length; k++) {
      const d = Math.hypot(points[k].x - mx, points[k].y - my);
      // 同じ距離なら、後に描いた（上に重なっている）点を選ぶ
      if (d <= best) {
        best = d;
        index = k;
      }
    }
    setState(index === null ? null : { index, position: { x: e.clientX, y: e.clientY } });
  }

  function onPointerLeave(e: PointerEvent<SVGRectElement>) {
    if (e.pointerType === "touch") return;
    setState(null);
  }

  return { index: state?.index ?? null, position: state?.position ?? null, handlers: { onPointerMove, onPointerLeave }, dismiss };
}
