"use client";

import { useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { ChartLayout } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { Legend } from "../chart/Legend.js";
import { AXIS_FONT_SIZE, textWidth } from "../chart/scale.js";
import { SERIES_STROKE, seriesIndex } from "../chart/series.js";
import { RING_GAP, SPACE_XS } from "../chart/spacing.js";
import { ChartTooltipContent, usePointerPick } from "../chart/useChartHover.js";

/** 円形の進みの1つのリング */
export interface RadialChartItem {
  /** リングの名前。凡例、ツールチップ、値の表の1列目に出す */
  name: string;
  /** 今の値。0以上にする。値のないリングは null にする */
  value: number | null;
  /** 目標（満点）の値。弧は value / max の割合まで塗る。省いたときは100 */
  max?: number;
  /** このリングの値の単位。リングごとに単位が違うとき（「kcal」「分」）だけ渡す。省いたときは、部品の unit */
  unit?: string;
}

export interface RadialChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「今月の目標の8割まで進みました。」のようにする */
  description: string;
  /** リング。外側から順に描く。3つまで */
  items: readonly RadialChartItem[];
  /**
   * 形。full は円（円形の進み）、half は半円（ゲージ）。省いたときは full。
   * どちらも、弧を今の値の割合まで塗る。ゲージにも針は描かない（docs/chart/drawing.md の CHART-025）
   */
  shape?: "full" | "half";
  /** 値の単位（「%」「点」「件」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 値の名前。値の表の列の見出しと、ツールチップに出す。省いたときは「値」 */
  valueLabel?: string;
  /** 目標（max）の名前（「目標」「満点」）。リングが1つのときに数値の下に出し、値の表の列の見出しにもする。省いたときは「目標」 */
  maxLabel?: string;
  /** リングの名前の列の見出し。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /** 値が1つもないときの文。省いたときは「まだデータがありません。」 */
  emptyMessage?: string;
  /** 図の高さ（px）。省いたときは、full が240、half が160。幅は、置いた場所の幅に合わせる */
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

// リングの数の上限（docs/chart/drawing.md の CHART-024）。内側のリングほど短くなり、4つ目からは弧の長さを見比べられない
const MAX_RINGS = 3;

// リングの太さ（px）。間隔ではなく形の値（docs/chart/size-and-spacing.md の「間隔」の表の外）
const RING_WIDTH = 16;

const isValue = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);
const maxOf = (item: RadialChartItem) => item.max ?? 100;

// 目標に対する割合（%）。小数第1位までにする。値がないか、目標が0以下のときは null
function ratioOf(item: RadialChartItem): number | null {
  const max = maxOf(item);
  if (!isValue(item.value) || !(max > 0)) return null;
  return Math.round((item.value / max) * 1000) / 10;
}

// 弧を塗る割合（0〜1）。目標を超えたときは1周（半円では端まで）で止め、2周目は描かない。超えた量は文字の値で読む
function fillOf(item: RadialChartItem): number {
  const ratio = ratioOf(item);
  return ratio === null ? 0 : Math.min(1, Math.max(0, ratio / 100));
}

// 開発時の知らせ。リングが多すぎるとき（CHART-024）と、負の値や0以下の目標を渡したとき
function useRadialWarning(items: readonly RadialChartItem[]) {
  const tooMany = items.length > MAX_RINGS;
  const invalid = items.some(item => (isValue(item.value) && item.value < 0) || !(maxOf(item) > 0));
  useEffect(() => {
    if (tooMany) console.warn(`RadialChart: リングは${MAX_RINGS}つまでにする。4つ以上は BarList か表で示す（docs/chart/drawing.md の CHART-024）`);
  }, [tooMany]);
  useEffect(() => {
    if (invalid) console.warn("RadialChart: value は0以上、max は0より大きくする。上限や目標のない量は、円形の進みで描かない（docs/chart/drawing.md の CHART-026）");
  }, [invalid]);
}

// 点数や目標に対する割合を、円の弧で示す。shape="half" で、半円のゲージにする。
// 弧は、真上（半円では左の端）から時計回りに、目標に対する割合まで塗る。リングは3つまで外側から重ね、系列の色（chart-1〜chart-3）で塗る。
// 色だけで見分けさせず、凡例とツールチップの見本で、何番目のリングかを形で示す（docs/chart/color.md の CHART-002）。
// リングが1つのときは、真ん中に数値と目標を書く。2つ以上のときは、凡例に名前と数値を並べる
export function RadialChart({
  items,
  shape = "full",
  unit,
  valueLabel = "値",
  maxLabel = "目標",
  categoryLabel = "項目",
  height,
  ...props
}: RadialChartProps) {
  useRadialWarning(items);
  const rings = items.slice(0, MAX_RINGS);
  const ratioLabel = `${maxLabel}に対する割合`;
  const unitOf = (item: RadialChartItem) => item.unit ?? unit;
  const legend =
    rings.length > 1 ? (
      <Legend
        items={rings.map((item, i) => ({
          name: item.name,
          value: formatValue(item.value, unitOf(item)),
          swatch: <RingSwatch index={i} count={rings.length} shape={shape} />,
        }))}
      />
    ) : undefined;

  return (
    <ChartLayout
      {...props}
      component="RadialChart"
      seriesNames={rings.map(item => item.name)}
      empty={!items.some(item => isValue(item.value))}
      height={height ?? (shape === "half" ? 160 : 240)}
      swatch={i => <RingSwatch index={i} count={rings.length} shape={shape} />}
      legend={legend}
      maxSeries={Infinity}
      table={
        <Table>
          <caption className="sr-only">{props.label}</caption>
          <TableHead>
            <TableRow>
              <TableHeaderCell>{categoryLabel}</TableHeaderCell>
              <TableHeaderCell className="text-right">{valueLabel}</TableHeaderCell>
              <TableHeaderCell className="text-right">{maxLabel}</TableHeaderCell>
              <TableHeaderCell className="text-right">{ratioLabel}</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {/* 値の表には、描かない4つ目からのリングも含めて、すべてを出す（docs/chart/drawing.md の CHART-024） */}
            {items.map((item, i) => (
              <TableRow key={i}>
                <TableHeaderCell scope="row">{item.name}</TableHeaderCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(item.value, unitOf(item))}</TableCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(maxOf(item), unitOf(item))}</TableCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(ratioOf(item), "%")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      }
    >
      {size => (
        <RadialPlot rings={rings} shape={shape} unitOf={unitOf} valueLabel={valueLabel} maxLabel={maxLabel} ratioLabel={ratioLabel} {...size} />
      )}
    </ChartLayout>
  );
}

// 中心（cx, cy）から半径 r の円の上の、角度 angle（ラジアン。0 が右、時計回り）の点
function at(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

// 角度 start から、時計回りに span（ラジアン）だけ進む弧の線。1周のときは、半周の弧を2つつないで円にする
function arcPath(cx: number, cy: number, r: number, start: number, span: number): string {
  if (span >= Math.PI * 2 - 1e-6) {
    const a = at(cx, cy, r, start);
    const b = at(cx, cy, r, start + Math.PI);
    return `M${a.x} ${a.y}A${r} ${r} 0 1 1 ${b.x} ${b.y}A${r} ${r} 0 1 1 ${a.x} ${a.y}`;
  }
  const a = at(cx, cy, r, start);
  const b = at(cx, cy, r, start + span);
  return `M${a.x} ${a.y}A${r} ${r} 0 ${span > Math.PI ? 1 : 0} 1 ${b.x} ${b.y}`;
}

// 形ごとの、弧の始まりの角度と、目標まで塗ったときの角度の幅。円は真上から1周、半円は左の端から真上を通って右の端まで
function sweep(shape: "full" | "half"): { start: number; total: number } {
  return shape === "full" ? { start: -Math.PI / 2, total: Math.PI * 2 } : { start: Math.PI, total: Math.PI };
}

// 凡例とツールチップの見本。リングの数だけ同心の弧を細い線で描き、そのリングの位置の弧だけを系列の色で太く描く。
// 色を見分けられなくても、外から何番目のリングかが形で分かる
function RingSwatch({ index, count, shape }: { index: number; count: number; shape: "full" | "half" }) {
  const { start, total } = sweep(shape);
  const cy = shape === "full" ? 8 : 12;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0">
      {Array.from({ length: count }, (_, i) => {
        const r = 7 - i * 2.5;
        return i === index ? (
          <path key={i} d={arcPath(8, cy, r, start, total)} fill="none" strokeWidth="2" className={SERIES_STROKE[seriesIndex(i)]} />
        ) : (
          <path key={i} d={arcPath(8, cy, r, start, total)} fill="none" strokeWidth="1" className="stroke-muted-foreground" />
        );
      })}
    </svg>
  );
}

// 真ん中の数値の文字の大きさ（text-2xl）と、その下の目標の文字の大きさ（text-xs）
const VALUE_FONT_SIZE = 24;

interface RadialPlotProps {
  rings: readonly RadialChartItem[];
  shape: "full" | "half";
  unitOf: (item: RadialChartItem) => string | undefined;
  valueLabel: string;
  maxLabel: string;
  ratioLabel: string;
  width: number;
  height: number;
}

function RadialPlot({ rings, shape, unitOf, valueLabel, maxLabel, ratioLabel, width, height }: RadialPlotProps) {
  const { start, total } = sweep(shape);
  // 円は、幅と高さの小さいほうを直径にして真ん中に置く。半円は、幅の半分と高さの小さいほうを半径にし、平らな辺を下にそろえる
  const outer = shape === "full" ? Math.min(width, height) / 2 : Math.min(width / 2, height);
  const cx = width / 2;
  const cy = shape === "full" ? height / 2 : (height + outer) / 2;
  // リングの太さの中央の半径。外側から順に、リングどうしの間（XS）をあけて内側へ並べる
  const radius = (i: number) => outer - RING_WIDTH / 2 - i * (RING_WIDTH + RING_GAP);
  const inner = outer - rings.length * RING_WIDTH - (rings.length - 1) * RING_GAP;

  // マウスの位置から、乗せているリングを決める。リングの太さに、隣との間の半分ずつを足した帯で判定する。半円では、平らな辺より下では出さない
  const hover = usePointerPick((x, y) => {
    if (shape === "half" && y > cy) return null;
    const d = Math.hypot(x - cx, y - cy);
    const i = Math.floor((outer + RING_GAP / 2 - d) / (RING_WIDTH + RING_GAP));
    return i >= 0 && i < rings.length ? i : null;
  });
  const active = hover.index;
  const activeItem = active !== null ? rings[active] : undefined;

  // リングが1つのときは、真ん中に数値と目標を書く。内側の円に収まらないときは書かない（値は値の表とツールチップで読める）
  const single = rings.length === 1 ? rings[0] : undefined;
  const valueText = single ? formatValue(single.value, unitOf(single)) : "";
  const maxText = single ? `${maxLabel} ${formatValue(maxOf(single), unitOf(single))}` : "";
  const room = shape === "full" ? inner * 2 * 0.8 : inner * 2 * 0.9;
  const showCenter =
    single !== undefined &&
    textWidth(valueText, VALUE_FONT_SIZE) <= room &&
    textWidth(maxText) <= room &&
    VALUE_FONT_SIZE + SPACE_XS + AXIS_FONT_SIZE <= (shape === "full" ? inner * 2 * 0.8 : inner * 0.9);
  // 円では、数値と目標の2行の組を中心にそろえる。半円では、目標の行の下端を平らな辺にそろえる
  const maxBaseline = shape === "full" ? cy + (VALUE_FONT_SIZE + SPACE_XS + AXIS_FONT_SIZE) / 2 : cy;
  const valueBaseline = maxBaseline - AXIS_FONT_SIZE - SPACE_XS;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {rings.map((item, i) => {
          const r = radius(i);
          const fill = fillOf(item);
          return (
            <g key={i}>
              {/* 溝。目標までの長さを、塗った弧と同じ太さの muted で示す */}
              <path d={arcPath(cx, cy, r, start, total)} fill="none" strokeWidth={RING_WIDTH} className="stroke-muted" />
              {fill > 0 && (
                <path d={arcPath(cx, cy, r, start, total * fill)} fill="none" strokeWidth={RING_WIDTH} className={SERIES_STROKE[seriesIndex(i)]} />
              )}
            </g>
          );
        })}
        {/* マウスを乗せているリングを、外側と内側の線で示す。線はリングどうしの間（XS）に描き、弧に重ねない */}
        {active !== null && (
          <g fill="none" strokeWidth="2" className="stroke-foreground">
            <path d={arcPath(cx, cy, radius(active) + RING_WIDTH / 2 + 1, start, total)} />
            <path d={arcPath(cx, cy, radius(active) - RING_WIDTH / 2 - 1, start, total)} />
          </g>
        )}
        {showCenter && (
          <>
            <text x={cx} y={valueBaseline} textAnchor="middle" className="fill-foreground text-2xl font-semibold tabular-nums">
              {valueText}
            </text>
            <text x={cx} y={maxBaseline} textAnchor="middle" className="fill-muted-foreground text-xs tabular-nums">
              {maxText}
            </text>
          </>
        )}
        {/* マウスの位置を受け取る、透明な受け皿。半円では、平らな辺より上だけにする */}
        <rect
          x={cx - outer - RING_GAP}
          y={cy - outer - RING_GAP}
          width={(outer + RING_GAP) * 2}
          height={shape === "full" ? (outer + RING_GAP) * 2 : outer + RING_GAP}
          fill="transparent"
          {...hover.handlers}
        />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && activeItem && (
          <ChartTooltipContent
            label={activeItem.name}
            rows={[
              {
                name: valueLabel,
                swatch: rings.length > 1 ? <RingSwatch index={active} count={rings.length} shape={shape} /> : undefined,
                value: formatValue(activeItem.value, unitOf(activeItem)),
              },
              { name: maxLabel, value: formatValue(maxOf(activeItem), unitOf(activeItem)) },
              { name: ratioLabel, value: formatValue(ratioOf(activeItem), "%") },
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
