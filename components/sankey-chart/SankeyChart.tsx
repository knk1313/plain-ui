"use client";

import { useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { ChartLayout } from "../chart/ChartFrame.js";
import { ChartTooltip } from "../chart/ChartTooltip.js";
import { formatValue } from "../chart/format.js";
import { AXIS_FONT_SIZE, LABEL_MAX, textWidth, truncate } from "../chart/scale.js";
import { AREA_OPACITY, MAX_SERIES, SERIES_FILL, SERIES_STROKE, seriesIndex } from "../chart/series.js";
import { LABEL_GAP, NODE_GAP } from "../chart/spacing.js";
import { ChartTooltipContent, usePointerPick } from "../chart/useChartHover.js";

/** サンキー図の1つの流れ */
export interface SankeyLink {
  /** 流れの元の項目の名前 */
  source: string;
  /** 流れの先の項目の名前 */
  target: string;
  /** 流れの量。0以上にする */
  value: number;
}

export interface SankeyChartProps {
  /** グラフの名前。図の上に出し、図と値の表の名前にもする */
  label: string;
  /** グラフが伝える要点を、1〜2文で書く。「申し込みの半分は、検索から来ています。」のようにする */
  description: string;
  /**
   * 流れ。項目は、名前で結びつける。項目の段（列）は、最初の元から数えた流れの数で決まり、同じ段の項目は、流れに初めて出た順に上から並べる。
   * 1つの段の項目は5つまでにする（docs/chart/color.md の CHART-029）。流れを元の項目へ戻さない（docs/chart/drawing.md の CHART-028）
   */
  links: readonly SankeyLink[];
  /** 量の単位（「件」「万円」）。値の書き方は docs/writing/date-and-number.md の「日付、数値、単位」に従う */
  unit?: string;
  /** 量の名前（「申し込みの数」）。値の表の列の見出しと、ツールチップに出す。省いたときは「量」 */
  valueLabel?: string;
  /** 値の表の、流れの元の列の見出し。省いたときは「元」 */
  sourceLabel?: string;
  /** 値の表の、流れの先の列の見出し。省いたときは「先」 */
  targetLabel?: string;
  /** 値が1つもないときの文。省いたときは「まだデータがありません。」 */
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

// 項目の棒の太さ（px）。間隔ではなく形の値（docs/chart/size-and-spacing.md の「間隔」の表の外）
const NODE_WIDTH = 12;

const RATIO_LABEL = "元に対する割合";

interface SankeyNode {
  name: string;
  /** 段（0 が最初の元） */
  column: number;
  /** 段の中の順番。系列の色（chart-1〜chart-5）を、この順に使う */
  order: number;
  /** 量。入る流れの和と、出る流れの和の大きいほう */
  value: number;
}

interface Graph {
  nodes: SankeyNode[];
  /** 描く流れ（量が0より大きく、元へ戻らないもの）。source と target は nodes の添え字 */
  links: { source: number; target: number; value: number; index: number }[];
  columns: number;
  /** 元へ戻る流れ（同じ項目への流れを含む）として、描かなかった流れの、links の添え字 */
  cyclic: number[];
}

const isPositive = (v: number) => Number.isFinite(v) && v > 0;

// 流れから、項目、段、量を決める。段は、最初の元（入る流れのない項目）から数えた、いちばん長い流れの数にする。
// 元へ戻る流れ（循環）は、段を決められないので描かない。描かないのは戻る流れだけにし、その先の流れは描く
function buildGraph(links: readonly SankeyLink[]): Graph {
  const names: string[] = [];
  const indexOf = new Map<string, number>();
  const nodeOf = (name: string) => {
    if (!indexOf.has(name)) {
      indexOf.set(name, names.length);
      names.push(name);
    }
    return indexOf.get(name) as number;
  };
  const edges = links
    .map((link, index) => ({ source: nodeOf(link.source), target: nodeOf(link.target), value: link.value, index }))
    .filter(edge => isPositive(edge.value));

  // 戻る流れを見つける。入る流れのない項目から順に、流れを渡した順に深さ優先でたどり、たどっている途中の項目へ戻る流れ（後退辺）を戻る流れとする。
  // 同じ項目への流れも、たどっている途中の項目へ戻るので、ここで見つかる。入る流れのない項目からたどれない循環は、名前が先に出た項目からたどる
  const state = names.map(() => 0); // 0：まだ、1：たどっている途中、2：たどり終えた
  const back = new Set<number>();
  const visit = (node: number) => {
    state[node] = 1;
    for (const edge of edges) {
      if (edge.source !== node) continue;
      if (state[edge.target] === 1) back.add(edge.index);
      else if (state[edge.target] === 0) visit(edge.target);
    }
    state[node] = 2;
  };
  const roots = names.map((_, i) => i).filter(i => !edges.some(edge => edge.target === i));
  for (const node of [...roots, ...names.map((_, i) => i)]) if (state[node] === 0) visit(node);
  const drawn = edges.filter(edge => !back.has(edge.index));

  // 残りの流れには循環がないので、入る流れのない項目から順に、段を決める（Kahn の方法）
  const depth = names.map(() => 0);
  const incoming = names.map((_, i) => drawn.filter(edge => edge.target === i).length);
  const queue = names.map((_, i) => i).filter(i => incoming[i] === 0);
  while (queue.length > 0) {
    const node = queue.shift() as number;
    for (const edge of drawn) {
      if (edge.source !== node) continue;
      depth[edge.target] = Math.max(depth[edge.target] ?? 0, (depth[node] ?? 0) + 1);
      incoming[edge.target] = (incoming[edge.target] ?? 0) - 1;
      if (incoming[edge.target] === 0) queue.push(edge.target);
    }
  }
  const used = new Set(drawn.flatMap(edge => [edge.source, edge.target]));
  const columns = Math.max(0, ...[...used].map(i => (depth[i] ?? 0) + 1));
  const counts = Array.from({ length: columns }, () => 0);
  const nodes = names.map((name, i) => {
    const sum = (key: "source" | "target") => drawn.filter(edge => edge[key] === i).reduce((total, edge) => total + edge.value, 0);
    const column = depth[i] ?? 0;
    const order = used.has(i) ? (counts[column] = (counts[column] ?? 0) + 1) - 1 : -1;
    return { name, column, order, value: Math.max(sum("source"), sum("target")) };
  });
  return { nodes, links: drawn, columns, cyclic: [...back].sort((a, b) => a - b) };
}

// 開発時の知らせ。1つの段に6つ以上の項目があるとき（CHART-029）、元へ戻る流れがあるとき（CHART-028）、負の量を渡したとき
function useSankeyWarning(graph: Graph, links: readonly SankeyLink[]) {
  const crowded = Array.from({ length: graph.columns }, (_, c) => graph.nodes.filter(n => n.column === c && n.order >= 0).length).some(n => n > MAX_SERIES);
  const negative = links.some(link => link.value < 0);
  useEffect(() => {
    if (crowded) console.warn(`SankeyChart: 1つの段の項目は${MAX_SERIES}つまでにする。小さい項目は「その他」にまとめる（docs/chart/color.md の CHART-029）`);
  }, [crowded]);
  const cyclic = graph.cyclic.length > 0;
  useEffect(() => {
    if (cyclic) console.warn("SankeyChart: 元の項目へ戻る流れ（同じ項目への流れを含む）は描けない。戻る流れは、別の項目の名前にするか、表で示す（docs/chart/drawing.md の CHART-028）");
  }, [cyclic]);
  useEffect(() => {
    if (negative) console.warn("SankeyChart: 流れの量は0以上にする。負の量の流れは描かない");
  }, [negative]);
}

// 元の量に対する、その流れの量の割合（%）。小数第1位まで
function ratioOf(graph: Graph, link: SankeyLink): number | null {
  const source = graph.nodes.find(node => node.name === link.source);
  if (!source || !(source.value > 0) || !Number.isFinite(link.value)) return null;
  return Math.round((link.value / source.value) * 1000) / 10;
}

// 量の流れと分かれ方を、帯の太さで示す。項目は段ごとに縦の棒で並べ、名前と量を棒の横に書く。
// 項目の棒は、段の中の順に系列の色（chart-1〜chart-5）で塗り、流れの帯は、元の項目の色で薄く塗って、縁を元の色の線で描く。
// 項目は名前で、流れは両端の項目とのつながりで見分けるので、色だけで区別させない（docs/chart/color.md の CHART-002）
export function SankeyChart({ links, unit, valueLabel = "量", sourceLabel = "元", targetLabel = "先", ...props }: SankeyChartProps) {
  const graph = buildGraph(links);
  useSankeyWarning(graph, links);

  return (
    <ChartLayout
      {...props}
      component="SankeyChart"
      seriesNames={[]}
      empty={graph.links.length === 0}
      swatch={() => null}
      table={
        <>
          <Table>
            <caption className="sr-only">{props.label}</caption>
            <TableHead>
              <TableRow>
                <TableHeaderCell>{sourceLabel}</TableHeaderCell>
                <TableHeaderCell>{targetLabel}</TableHeaderCell>
                <TableHeaderCell className="text-right">{valueLabel}</TableHeaderCell>
                <TableHeaderCell className="text-right">{RATIO_LABEL}</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {links.map((link, i) => (
                <TableRow key={i}>
                  <TableHeaderCell scope="row">{link.source}</TableHeaderCell>
                  <TableCell>{link.target}</TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(link.value, unit)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatValue(ratioOf(graph, link), "%")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {/* 図に描かなかった戻る流れを、表の下に書く。表には、すべての流れを載せている */}
          {graph.cyclic.length > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              元の項目へ戻る流れ（{graph.cyclic.map(i => `${links[i]?.source}から${links[i]?.target}`).join("、")}）は、図に描いていません。
            </p>
          )}
        </>
      }
    >
      {size => <SankeyPlot graph={graph} links={links} unit={unit} valueLabel={valueLabel} {...size} />}
    </ChartLayout>
  );
}

interface SankeyPlotProps {
  graph: Graph;
  links: readonly SankeyLink[];
  unit?: string;
  valueLabel: string;
  width: number;
  height: number;
}

// 3次のベジェ曲線の、t（0〜1）の位置の値
const bezier = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

function SankeyPlot({ graph, links, unit, valueLabel, width, height }: SankeyPlotProps) {
  const { nodes, columns } = graph;
  const visible = nodes.filter(node => node.order >= 0);
  // 項目の名前と量の文字。名前のあとに S をあけて量を書く
  const valueText = (node: SankeyNode) => formatValue(node.value, unit);
  const labelWidth = (node: SankeyNode) => Math.min(LABEL_MAX, textWidth(node.name)) + LABEL_GAP + textWidth(valueText(node));
  // 最初の段の名前は棒の左に、最後の段の名前は棒の右に書くので、その幅を左右にあける。あける幅は、図の幅の1/4までにする
  const gutter = (column: number) =>
    Math.min(width / 4, Math.max(0, ...visible.filter(node => node.column === column).map(labelWidth)) + LABEL_GAP);
  const leftGutter = gutter(0);
  const rightGutter = columns > 1 ? gutter(columns - 1) : 0;
  const span = Math.max(1, width - leftGutter - rightGutter - NODE_WIDTH);
  const nodeX = (column: number) => leftGutter + (columns > 1 ? (span * column) / (columns - 1) : 0);

  // 量の縦の倍率。どの段も、項目の棒と、項目どうしの間（M）が、高さに収まるようにする
  const scale = Math.min(
    ...Array.from({ length: columns }, (_, c) => {
      const inColumn = visible.filter(node => node.column === c);
      const total = inColumn.reduce((sum, node) => sum + node.value, 0);
      return total > 0 ? Math.max(0, height - NODE_GAP * (inColumn.length - 1)) / total : Infinity;
    }),
  );
  const k = Number.isFinite(scale) ? scale : 0;
  // 項目の棒の上端。段の中で、上から順に積む
  const nodeY = nodes.map(() => 0);
  for (let c = 0; c < columns; c++) {
    let y = 0;
    for (const node of visible.filter(n => n.column === c).sort((a, b) => a.order - b.order)) {
      nodeY[nodes.indexOf(node)] = y;
      y += node.value * k + NODE_GAP;
    }
  }

  // 流れの帯の、元と先での上端。元では先の項目の上下の順に、先では元の項目の上下の順に積み、帯どうしを交差させにくくする
  const offsetOut = nodes.map(() => 0);
  const offsetIn = nodes.map(() => 0);
  const bands = graph.links.map(link => ({ link, sy: 0, ty: 0, thickness: link.value * k }));
  const byTarget = [...bands].sort((a, b) => (nodeY[a.link.target] ?? 0) - (nodeY[b.link.target] ?? 0));
  for (const band of byTarget) {
    band.sy = (nodeY[band.link.source] ?? 0) + (offsetOut[band.link.source] ?? 0);
    offsetOut[band.link.source] = (offsetOut[band.link.source] ?? 0) + band.thickness;
  }
  const bySource = [...bands].sort((a, b) => (nodeY[a.link.source] ?? 0) - (nodeY[b.link.source] ?? 0));
  for (const band of bySource) {
    band.ty = (nodeY[band.link.target] ?? 0) + (offsetIn[band.link.target] ?? 0);
    offsetIn[band.link.target] = (offsetIn[band.link.target] ?? 0) + band.thickness;
  }
  const geometry = bands.map(band => {
    const x0 = nodeX(nodes[band.link.source]?.column ?? 0) + NODE_WIDTH;
    const x1 = nodeX(nodes[band.link.target]?.column ?? 0);
    const xm = (x0 + x1) / 2;
    const t = band.thickness;
    const d = `M${x0} ${band.sy}C${xm} ${band.sy} ${xm} ${band.ty} ${x1} ${band.ty}L${x1} ${band.ty + t}C${xm} ${band.ty + t} ${xm} ${band.sy + t} ${x0} ${band.sy + t}Z`;
    return { ...band, x0, x1, xm, d };
  });

  // マウスの位置から、乗せている項目か流れを決める。番号は、流れを 0〜、項目を流れの数〜にする。項目の棒を先に判定する
  const hover = usePointerPick((x, y) => {
    for (const node of visible) {
      const i = nodes.indexOf(node);
      const left = nodeX(node.column);
      const top = nodeY[i] ?? 0;
      if (x >= left - 2 && x <= left + NODE_WIDTH + 2 && y >= top - 2 && y <= top + node.value * k + 2) return geometry.length + i;
    }
    for (let i = geometry.length - 1; i >= 0; i--) {
      const g = geometry[i];
      if (!g || x < g.x0 || x > g.x1) continue;
      // 横の位置 x になる t を、二分法で探す（x は t について単調に増える）
      let lo = 0;
      let hi = 1;
      for (let step = 0; step < 20; step++) {
        const mid = (lo + hi) / 2;
        if (bezier(g.x0, g.xm, g.xm, g.x1, mid) < x) lo = mid;
        else hi = mid;
      }
      const center = bezier(g.sy, g.sy, g.ty, g.ty, lo) + g.thickness / 2;
      if (Math.abs(y - center) <= Math.max(g.thickness / 2, 2)) return i;
    }
    return null;
  });
  const active = hover.index;
  const activeLink = active !== null && active < geometry.length ? geometry[active] : undefined;
  const activeNode = active !== null && active >= geometry.length ? nodes[active - geometry.length] : undefined;
  const nameOf = (i: number) => nodes[i]?.name ?? "";
  const original = activeLink ? links[activeLink.link.index] : undefined;

  return (
    <>
      <svg aria-hidden="true" width={width} height={height} className="block overflow-visible">
        {/* 流れの帯。元の項目の色で薄く塗り、縁を元の色の線で描いて、背景との 3:1 を縁で受け持つ（docs/color/data-viz.md の「グラフ、チャート」） */}
        {geometry.map((g, i) => {
          const color = seriesIndex(nodes[g.link.source]?.order ?? 0);
          return <path key={i} d={g.d} fillOpacity={AREA_OPACITY} strokeWidth="1" className={`${SERIES_FILL[color]} ${SERIES_STROKE[color]}`} />;
        })}
        {activeLink && <path d={activeLink.d} fill="none" strokeWidth="2" className="stroke-foreground" />}
        {visible.map(node => {
          const i = nodes.indexOf(node);
          const x = nodeX(node.column);
          const y = nodeY[i] ?? 0;
          const h = Math.max(1, node.value * k);
          // 最初の段（段が1つでないとき）は棒の左に右そろえで、ほかの段は棒の右に書く
          const onLeft = node.column === 0 && columns > 1;
          const room = onLeft ? leftGutter - LABEL_GAP : node.column === columns - 1 ? rightGutter - LABEL_GAP : span / Math.max(columns - 1, 1) - NODE_WIDTH - LABEL_GAP * 2;
          // 名前と量が収まらないときは、量を省いて名前を優先する（量はツールチップと値の表で読める）。それでも長い名前は「…」で切り詰める
          const fullValue = valueText(node);
          const both = Math.min(LABEL_MAX, textWidth(node.name)) + LABEL_GAP + textWidth(fullValue) <= room;
          const value = both ? fullValue : "";
          const name = truncate(node.name, Math.max(0, both ? room - LABEL_GAP - textWidth(fullValue) : room));
          return (
            <g key={i}>
              <rect x={x} y={y} width={NODE_WIDTH} height={h} className={SERIES_FILL[seriesIndex(node.order)]} />
              {node === activeNode && <rect x={x - 1} y={y - 1} width={NODE_WIDTH + 2} height={h + 2} fill="none" strokeWidth="2" className="stroke-foreground" />}
              <text
                x={onLeft ? x - LABEL_GAP : x + NODE_WIDTH + LABEL_GAP}
                y={Math.min(Math.max(y + h / 2, AXIS_FONT_SIZE / 2), height - AXIS_FONT_SIZE / 2)}
                textAnchor={onLeft ? "end" : "start"}
                dominantBaseline="central"
                className="text-xs"
              >
                <tspan className="fill-foreground">{name}</tspan>
                {value && (
                  <tspan dx={LABEL_GAP} className="fill-muted-foreground tabular-nums">
                    {value}
                  </tspan>
                )}
              </text>
            </g>
          );
        })}
        {/* マウスの位置を受け取る、透明な受け皿 */}
        <rect x={0} y={0} width={width} height={height} fill="transparent" {...hover.handlers} />
      </svg>
      <ChartTooltip position={hover.position} onDismiss={hover.dismiss}>
        {activeLink && original && (
          <ChartTooltipContent
            label={`${nameOf(activeLink.link.source)}から${nameOf(activeLink.link.target)}`}
            rows={[
              { name: valueLabel, value: formatValue(original.value, unit) },
              { name: RATIO_LABEL, value: formatValue(ratioOf(graph, original), "%") },
            ]}
          />
        )}
        {activeNode && <ChartTooltipContent label={activeNode.name} rows={[{ name: valueLabel, value: valueText(activeNode) }]} />}
      </ChartTooltip>
    </>
  );
}
