# エリアチャート

`AreaChart` は、時間に沿った推移を、折れ線の下を塗った面で示す。推移とあわせて量の大きさを見せたいときと、内訳を積み上げて合計の推移を見せたいときに使う。描き方、色、軸、凡例、読み上げ、ツールチップの決まりは [chart.md](../chart.md) に従う。

| 見せたいこと | 使う部品 |
| --- | --- |
| 推移の形だけ（いつ上がり、いつ戻ったか） | 折れ線グラフ（`LineChart`） |
| 推移と、その量の大きさ | エリアチャート（`AreaChart`） |
| 推移と、内訳を足した合計（窓口ごとの問い合わせと、その合計） | 積み上げのエリアチャート（`AreaChart` の `stacked`） |
| 項目ごとの量の比べ（時間に沿わない） | 棒グラフ（`BarChart`） |

積み上げないとき（重ねるとき）は、どの系列も0から塗り、面を薄くして後ろの系列を透かす。系列が3つ以上で線が重なりやすいときは、折れ線グラフにする。

## props

[グラフの部品](./chart.md) の props（`label`、`description`、`labels`、`series`、`unit`、`valueLabel`、`categoryLabel`、`emptyMessage`、`height`、`className`）をすべて受け取る。ほかに、次の props を受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `stacked` | 真偽値 | 系列を積み上げるか。省いたときは `false`。`true` にすると、1つ目の系列を下にして順に積み上げ、いちばん上の縁が合計になる。足し合わせて意味のある、0以上の量だけを積み上げる（[chart/drawing.md](../chart/drawing.md) の CHART-010、CHART-011） |
| `emphasis` | 文字列 | 強調したい系列の名前（`series` の `name` と一致させる）。指定すると、その系列だけ通常の面と線で描き、ほかの系列は実線のグレー（`muted-foreground`）の面と線にする（[chart.md](./chart.md) の「強調表示（emphasis）」） |

値の軸は、量を面の大きさで見せるので、いつも0から始める。`LineChart` の `includeZero` は受け取らない（[chart/axis.md](../chart/axis.md) の CHART-003）。

## 例

```tsx
<AreaChart
  label="種類ごとの保存した容量"
  description="合計は約2倍に増え、増えた分の多くは画像です。"
  labels={["4月", "5月", "6月", "7月"]}
  series={[
    { name: "文書", values: [420, 450, 470, 500] },
    { name: "画像", values: [210, 260, 330, 400] },
    { name: "動画", values: [120, 140, 160, 180] },
  ]}
  unit="GB"
  valueLabel="保存した容量"
  categoryLabel="月"
  stacked
/>
```

## AreaChartの作り方

- `components/chart/` の共通の部品（`ChartFrame`、`ValueAxis`、`CategoryAxis`、`layoutPlot`、`HoverGuide`、`ChartTooltip`、`useChartHover`）を組み合わせて、SVGを描く
- 系列ごとに、面と上の縁の線を描く。面は系列の色を不透明度0.2（`AREA_OPACITY`）で塗り、上の縁は折れ線と同じ線の種類と印の形で描き分ける（[chart/color.md](../chart/color.md) の CHART-002）。凡例とツールチップの見本は `AreaSwatch` を使う
- 面をすべて先に塗り、その上に線と印を描く。後の系列の面で、前の系列の線を隠さない
- 積み上げるときは、それより前の系列の値の和を下の縁にする。値の軸の範囲は、積み上げた縁の最小と最大で決める
- 値のない項目（`null`）では、その系列の面と線を切る。積み上げるときは、値のない系列を和に足さず、その上の系列は残りの和の上に積む
- ツールチップと値の表には、積み上げた和ではなく、系列ごとの値を出す。合計の列や行は足さない
- 積み上げる系列に負の値があると、開発時に `console.warn` で知らせる

## 禁止事項

エリアチャートの禁止事項は、グラフをまたぐ決まりと一緒に、グラフの決まりの名前（`CHART`）で書く。積み上げについては、[chart/drawing.md](../chart/drawing.md) の CHART-010（足し合わせて意味のない値を積み上げない）と CHART-011（積み上げるエリアに負の値を入れない）を読む。
