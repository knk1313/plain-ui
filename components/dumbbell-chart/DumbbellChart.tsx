"use client";

import { horizontalTicks } from "../chart/Axis.js";
import { ChartFrame } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatNumber } from "../../lib/number.js";
import { formatValue } from "../chart/format.js";
import { AXIS_FONT_SIZE, LABEL_MAX, textWidth, truncate } from "../chart/scale.js";
import { PointSwatch, SeriesMarker } from "../chart/series.js";
import { LABEL_GAP, SPACE_XS } from "../chart/spacing.js";
import { ChartTooltipContent, useChartHover } from "../chart/useChartHover.js";

/** 1つの項目の、開始の値と終了の値。ないときは null */
export interface DumbbellItem {
  /** 項目の名前（「施策A」など）。行の左に出し、ツールチップと値の表の1列目に出す */
  label: string;
  /** 開始の値（before）。ないときは null */
  start: number | null;
  /** 終了の値（after）。ないときは null */
  end: number | null;
}

export interface DumbbellChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「施策Bは、ほかより大きく伸びました。」のようにする */
  description: string;
  /** 項目。1項目＝1行で、縦に並べる */
  items: readonly DumbbellItem[];
  /** 開始の値の名前（「施策前」）。凡例とツールチップ、値の表の列の見出しに出す。省いたときは「開始」 */
  startLabel?: string;
  /** 終了の値の名前（「施策後」）。省いたときは「終了」 */
  endLabel?: string;
  /** 値の単位（「件」「%」「MB」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 値の軸の名前（「スコア」）。単位があれば、後ろに括弧で付けて図の左上に出す */
  valueLabel?: string;
  /** 項目の名前の列の見出し。値の表の1列目の見出しにする。省いたときは「項目」 */
  categoryLabel?: string;
  /**
   * 値の軸を 0 から始めるか。省いたときは true。
   * false にすると、値の範囲に合わせて 0 より上から始め、端の目盛りの線に省略の印を付ける。
   * 量ではなく、開始から終了への変化の形を読ませたいときだけに使う（docs/chart/axis.md の CHART-003）
   */
  includeZero?: boolean;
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

const isValue = (v: number | null): v is number => typeof v === "number" && Number.isFinite(v);

// 1行の高さ（px）。印（半径5px）と、マウスを乗せたときの帯の面が収まる高さにする
const ROW_HEIGHT = 24;
// 図の上下の余白（px）。いちばん上と下の項目の印が、枠からはみ出さない分だけあける
const PAD_TOP = 8;
// 横の値の軸の高さ：目盛りの値と、描く領域との間（LABEL_GAP）＋文字の高さ
const AXIS_HEIGHT = LABEL_GAP + AXIS_FONT_SIZE;

// before→after の変化を、1項目＝1行に、開始と終了の2点とその間を結ぶ線で示す（lollipop chart、connected dot plot とも呼ばれる）。
// 項目を縦に並べ、値の軸は横にする。線は、系列の色ではなく muted-foreground の中立色で引き、2点だけを開始・終了の色で描き分ける（docs/chart/color.md の「色」）。
// 開始と終了の点は、散布図の点と同じく、中を半透明に塗り輪郭を色の線で描き、形でも描き分ける（CHART-002）
export function DumbbellChart({ items, startLabel = "開始", endLabel = "終了", unit, valueLabel, categoryLabel = "項目", includeZero = true, ...rest }: DumbbellChartProps) {
  const labels = items.map(item => item.label);
  const series = [
    { name: startLabel, values: items.map(item => item.start) },
    { name: endLabel, values: items.map(item => item.end) },
  ];
  const height = items.length > 0 ? items.length * ROW_HEIGHT + PAD_TOP + AXIS_HEIGHT : undefined;
  return (
    <ChartFrame
      {...rest}
      labels={labels}
      series={series}
      unit={unit}
      valueLabel={valueLabel}
      categoryLabel={categoryLabel}
      height={height}
      component="DumbbellChart"
      extraColumns={[{ name: "変化量", cells: items.map(item => changeText(item, unit)) }]}
      swatch={i => <PointSwatch index={i} />}
    >
      {size => <DumbbellPlot items={items} startLabel={startLabel} endLabel={endLabel} unit={unit} includeZero={includeZero} {...size} />}
    </ChartFrame>
  );
}

// 変化量の文。開始か終了のどちらかがないときは「—」。符号を付けて、増えたか減ったかを文字でも伝える
function changeText(item: DumbbellItem, unit?: string): string {
  if (!isValue(item.start) || !isValue(item.end)) return "—";
  const diff = item.end - item.start;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${formatValue(diff, unit)}`;
}

interface DumbbellPlotProps {
  items: readonly DumbbellItem[];
  startLabel: string;
  endLabel: string;
  unit?: string;
  includeZero: boolean;
  width: number;
  height: number;
}

function DumbbellPlot({ items, startLabel, endLabel, unit, includeZero, width, height }: DumbbellPlotProps) {
  const values = items.flatMap(item => [item.start, item.end]).filter(isValue);
  const range: [number, number] = values.length === 0 ? [0, 0] : [Math.min(...values), Math.max(...values)];

  // 左の列：項目の名前の幅（長い名前は LABEL_MAX までに切り詰める）
  const longest = Math.max(0, ...items.map(item => textWidth(item.label)));
  const leftWidth = Math.min(longest, LABEL_MAX) + LABEL_GAP;
  const plotHeight = Math.max(height - PAD_TOP - AXIS_HEIGHT, 1);

  // 右端の目盛りの値が、図の外へはみ出さない分だけ、描く領域の右を狭める（layoutScatterPlot と同じ考え方）
  let ticks = horizontalTicks(range, width - leftWidth, includeZero);
  const rightPad = Math.ceil(textWidth(formatNumber(ticks[ticks.length - 1] ?? 0)) / 2);
  const plotWidth = Math.max(width - leftWidth - rightPad, 1);
  ticks = horizontalTicks(range, plotWidth, includeZero);
  const lo = ticks[0] ?? 0;
  const hi = ticks[ticks.length - 1] ?? 1;
  const x = (value: number) => leftWidth + ((value - lo) / (hi - lo || 1)) * plotWidth;

  const hover = useChartHover({ left: leftWidth, top: PAD_TOP, width: plotWidth, height: plotHeight }, items.length, "y");
  const active = hover.index;
  const breakAt = lo > 0 ? lo : hi < 0 ? hi : null;
  const axisY = PAD_TOP + plotHeight + LABEL_GAP;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {/* マウスを乗せている項目の帯を、控えめな面で示す */}
        {active !== null && <rect x={0} y={PAD_TOP + ROW_HEIGHT * active} width={width} height={ROW_HEIGHT} className="fill-muted" />}
        {/* 横の値の軸：目盛りの縦線と、描く領域の下の値。0の線は、ほかの目盛りより濃くする */}
        {ticks.map(tick => (
          <g key={tick}>
            <line
              x1={x(tick)}
              x2={x(tick)}
              y1={PAD_TOP}
              y2={PAD_TOP + plotHeight}
              strokeWidth="1"
              className={tick === 0 ? "stroke-muted-foreground" : "stroke-border"}
              shapeRendering="crispEdges"
            />
            <text x={x(tick)} y={axisY} textAnchor="middle" dominantBaseline="hanging" className="fill-muted-foreground text-xs">
              {formatNumber(tick)}
            </text>
          </g>
        ))}
        {/* 軸を途中から始めたことを示す、省略の印。横の軸なので、端の目盛り線の下端に、2本の斜めの線を重ねる（docs/chart/axis.md の「軸と目盛り」） */}
        {breakAt !== null && (
          <g strokeWidth="1.5" className="stroke-muted-foreground">
            {[SPACE_XS, SPACE_XS * 2].map(dy => (
              <line key={dy} x1={x(breakAt) - 4} y1={PAD_TOP + plotHeight + dy - 4} x2={x(breakAt) + 4} y2={PAD_TOP + plotHeight + dy + 4} />
            ))}
          </g>
        )}
        {items.map((item, row) => {
          const y = PAD_TOP + ROW_HEIGHT * row + ROW_HEIGHT / 2;
          const hovered = row === active;
          return (
            <g key={row}>
              <text
                x={leftWidth - LABEL_GAP}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted-foreground text-xs"
              >
                {truncate(item.label, leftWidth - LABEL_GAP)}
              </text>
              {isValue(item.start) && isValue(item.end) && (
                <line x1={x(item.start)} x2={x(item.end)} y1={y} y2={y} strokeWidth="2" strokeLinecap="round" className="stroke-muted-foreground" />
              )}
              {isValue(item.start) && <SeriesMarker index={0} x={x(item.start)} y={y} size={hovered ? 11 : 9} paint={hovered ? "solid" : "translucent"} />}
              {isValue(item.end) && <SeriesMarker index={1} x={x(item.end)} y={y} size={hovered ? 11 : 9} paint={hovered ? "solid" : "translucent"} />}
            </g>
          );
        })}
        {/* マウスの位置と、タッチで押した位置を受け取る、透明な受け皿 */}
        <rect x={leftWidth} y={PAD_TOP} width={plotWidth} height={plotHeight} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {active !== null && (
          <ChartTooltipContent
            label={items[active]?.label ?? ""}
            rows={[
              { name: startLabel, swatch: <PointSwatch index={0} />, value: formatValue(items[active]?.start ?? null, unit) },
              { name: endLabel, swatch: <PointSwatch index={1} />, value: formatValue(items[active]?.end ?? null, unit) },
            ]}
          />
        )}
      </ChartTooltip>
    </>
  );
}
