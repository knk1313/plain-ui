# グラフの系列

グラフの線、棒、印を、系列ごとに描き分ける色。1つ目の系列は白黒にし、系列が1つだけのグラフは白黒で描く。2つ目からは、ブルー、オレンジ、パープル、グリーンの順に使う。アクセントの色を選んでも変わらない。

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `chart-1` | グラフの1つ目の系列。白黒の線、棒、印 | `stroke-chart-1`、`fill-chart-1`、`bg-chart-1` |
| `chart-2` | グラフの2つ目の系列。ブルーの線、棒、印 | `stroke-chart-2`、`fill-chart-2`、`bg-chart-2` |
| `chart-3` | グラフの3つ目の系列。オレンジの線、棒、印 | `stroke-chart-3`、`fill-chart-3`、`bg-chart-3` |
| `chart-4` | グラフの4つ目の系列。パープルの線、棒、印 | `stroke-chart-4`、`fill-chart-4`、`bg-chart-4` |
| `chart-5` | グラフの5つ目の系列。グリーンの線、棒、印 | `stroke-chart-5`、`fill-chart-5`、`bg-chart-5` |

どの色も、`background`、`card`、`popover`、`muted` との比を、ライトモードとダークモードの両方で3:1以上にする。2つ目から5つ目の色は明るさがほぼ同じなので、色の違いだけでは見分けにくい。系列は、線の種類、印の形、棒の模様でも描き分ける（[chart.md](../chart.md)）。

系列の色を、状態の色（`danger-solid` など）で代えない。状態の色を系列に使うと、系列が成功やエラーを示しているように読める。系列が6つ以上になるグラフは作らず、系列を分けるか、表で示す。

## ヒートマップの段

ヒートマップのセルを、値の大きさごとに5つの段で塗る色と、セルの上に書く値の色。1つの量の大小を示すので、系列の1つ目と同じく白黒にする。アクセントの色を選んでも変わらない。

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `heatmap-1` | ヒートマップの1段目のセルの面。いちばん薄い段 | `fill-heatmap-1`、`bg-heatmap-1` |
| `heatmap-2` | ヒートマップの2段目のセルの面 | `fill-heatmap-2`、`bg-heatmap-2` |
| `heatmap-3` | ヒートマップの3段目のセルの面 | `fill-heatmap-3`、`bg-heatmap-3` |
| `heatmap-4` | ヒートマップの4段目のセルの面 | `fill-heatmap-4`、`bg-heatmap-4` |
| `heatmap-5` | ヒートマップの5段目のセルの面。いちばん濃い段 | `fill-heatmap-5`、`bg-heatmap-5` |
| `heatmap-1-foreground` | heatmap-1 の上に書くセルの値 | `fill-heatmap-1-foreground`、`text-heatmap-1-foreground` |
| `heatmap-2-foreground` | heatmap-2 の上に書くセルの値 | `fill-heatmap-2-foreground`、`text-heatmap-2-foreground` |
| `heatmap-3-foreground` | heatmap-3 の上に書くセルの値 | `fill-heatmap-3-foreground`、`text-heatmap-3-foreground` |
| `heatmap-4-foreground` | heatmap-4 の上に書くセルの値 | `fill-heatmap-4-foreground`、`text-heatmap-4-foreground` |
| `heatmap-5-foreground` | heatmap-5 の上に書くセルの値 | `fill-heatmap-5-foreground`、`text-heatmap-5-foreground` |

段は、値が大きいほど、置いた面（`background`、`card`、`popover`）との差が大きくなるように並べる。ライトモードでは段が進むほど暗く、ダークモードでは段が進むほど明るくする。隣り合う段どうしの比は1.4:1以上、1段目と面の比は1.25:1以上にし、ライトモードとダークモードの両方で見分けられるようにする（`pnpm check:tokens` で測る）。

段の比は3:1に届かないので、セルの値は色の濃さだけで示さない。セルに値を書き、値の表とツールチップでも同じ値を読めるようにする（[components/heatmap-chart.md](../components/heatmap-chart.md)）。セルの値は、段ごとの `-foreground` で書き、セルの面との比を4.5:1以上にする。段によって、値の色が黒と白で入れ替わる。

## グラフ、チャート

線、棒、面などのグラフの要素は、背景に対して3:1以上にする。隣り合う系列どうしは、色の差の代わりに隙間や境界の線で区切ってよい。

例外は、エリアチャートの面と、サンキー図の流れの帯だけとする。面は、系列の色を不透明度0.2で薄く塗り、重なった後ろの系列と目盛りの線を透かして見せるので、3:1に届かない。系列の見分けと背景との比は、3:1以上の上の縁の線と印で受け持つ（[chart/color.md](../chart/color.md) の「色」、[components/area-chart.md](../components/area-chart.md)）。サンキー図の流れの帯も、同じ不透明度0.2で塗る。重なった帯と、その奥の帯の縁が透けて見えるようにするためである。帯の背景との比は、元の項目の色で帯の縁に引いた線で受け持つ（[components/sankey-chart.md](../components/sankey-chart.md)）。面だけで値や系列を示すグラフは作らない。

目盛りの線が3:1に届かないときは、値を読み取れるように、4.5:1以上の文字のラベルを要素のすぐ近くに置く。

系列を色だけで区別しない。直接のラベル、線の種類、マーカーの形のどれかを添える。

グラフが伝える要点を、1〜2文の説明でも示す。細かい値まで伝える必要があるときは、表を添える。

系列の色は「[グラフの系列](#グラフの系列)」のトークンを使う。描き方、軸、凡例、読み上げの決まりは [chart.md](../chart.md) に書く。

## 禁止事項

### ヒートマップの段を、ほかの面や文字に使わない

決まり：`COLOR-014`、検査：`review`

`heatmap-1`〜`heatmap-5` と、その `-foreground` を、ヒートマップのセル（貢献の記録のマスを含む）と、その凡例やツールチップの見本の外で使わない。白黒の段なので、灰色の面や区切りの色として使いたくなるが、段の値はヒートマップの見分けやすさに合わせて決めていて、ほかの面や文字との比は測っていない。値を変えたときに、関係のない画面の見た目まで変わる。面には `muted`、`secondary` などのニュートラルのトークンを使う。

```tsx
// NG：灰色の面がほしいので、ヒートマップの段を使う
<div className="bg-heatmap-2 p-4">…</div>

// OK
<div className="bg-muted p-4">…</div>
```
