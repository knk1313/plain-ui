# 色

系列は、[color/data-viz.md](../color/data-viz.md) の「グラフの系列」のトークン（`chart-1`〜`chart-5`）で、系列の順に塗る。1つ目の系列は白黒にし、系列が1つだけのグラフは白黒で描く。面との比は、[color/data-viz.md](../color/data-viz.md) と [color/contrast.md](../color/contrast.md) で決める。

系列は、色だけで区別しない。色に加えて、グラフの種類ごとに、次の描き分けを系列の順に使う。

| 系列 | 色 | 折れ線の線 | 折れ線の印 | 棒の模様 |
| --- | --- | --- | --- | --- |
| 1つ目 | `chart-1`（白黒） | 実線 | 丸 | 塗りつぶし |
| 2つ目 | `chart-2`（ブルー） | 破線 | 四角 | 斜線 |
| 3つ目 | `chart-3`（オレンジ） | 点線 | 三角 | 点 |
| 4つ目 | `chart-4`（パープル） | 一点鎖線 | ひし形 | 横線 |
| 5つ目 | `chart-5`（グリーン） | 長い破線 | 逆三角 | 格子 |

散布図の点は、折れ線の印と同じ形で描き分ける。点の中は半透明に塗り、輪郭を系列の色の線で描く。輪郭が背景と3:1以上で見え、重なった点も透けて見える。

レーダーチャートの多角形は、折れ線と同じ線の種類と印で描き分ける。

模様の棒は、模様の周りを系列の色の線で囲み、棒の形が背景と3:1以上で見えるようにする。項目の中で並べた棒どうしの間は、「間隔」の節に従う。

エリアチャートは、上の縁を、折れ線と同じ線の種類と印の形で描き分ける。面は、系列の色を不透明度0.2で薄く塗り、重なった後ろの系列と目盛りの線が透けて見えるようにする。面は3:1に届かないので、系列の見分けと背景との比は、上の縁の線と印で受け持つ。

系列は5つまでにする。6つ以上になるときは、系列を分けたグラフにするか、表で示す。

ヒートマップは、系列を描き分けず、1つの量の大小をセルの濃さで示す。濃さは、[color/data-viz.md](../color/data-viz.md#ヒートマップの段) の「ヒートマップの段」のトークン（`heatmap-1`〜`heatmap-5`）で塗る。段の差は3:1に届かないので、セルに値を書き、値の表とツールチップでも読めるようにする（[components/heatmap-chart.md](../components/heatmap-chart.md)）。

目盛りの線は `border`、0 の線と縦の案内の線と省略の印は `muted-foreground`、軸の文字は `muted-foreground` で描く。目盛りの線は3:1に届かないので、値は4.5:1以上の文字で、線のすぐ左に書く。

## 禁止事項

### 系列を色だけで区別しない

決まり：`CHART-002`、検査：`review`

系列を、色の違いだけで描き分けない。色の見分けにくい人には、どの線や棒がどの系列か分からない。2つ目から5つ目の系列の色は明るさがほぼ同じなので、白黒で印刷しても分からない。折れ線は線の種類と印の形、棒は模様でも描き分ける。

```tsx
// NG：色だけを変える
<path d={d} className="stroke-chart-2" />

// OK：線の種類も変え、点に印を付ける
<path d={d} strokeDasharray={SERIES_DASH[1]} className={SERIES_STROKE[1]} />
<SeriesMarker index={1} x={x} y={y} />
```

### 系列の色に状態の色を使わない

決まり：`CHART-007`、検査：`review`

系列を、`danger-solid` や `success-solid` のような状態の色で塗らない。系列が成功やエラーを示しているように読める。系列は `chart-1`〜`chart-5` で塗る。目標に届いたかどうかを示したいときは、色ではなく、要点の説明や値の表に書く。

```tsx
// NG
<rect className="fill-danger-solid" />

// OK
<rect className="fill-chart-2" />
```

### 6つ以上の系列を1つのグラフに描かない

決まり：`CHART-008`、検査：`review`

1つのグラフに、6つ以上の系列を描かない。描き分けが一巡して、同じ色と形の系列が2つになり、見分けられない。系列を分けたグラフにするか、表で示す。グラフの部品は、6つ以上の系列を渡すと、開発時に知らせる。

```tsx
// NG：部署が8つある
<LineChart label="部署ごとの申請" description="…" labels={quarters} series={eightDepartments} />

// OK：上位の5つをグラフにし、すべての部署は表で示す
<LineChart label="申請の多い5つの部署" description="…" labels={quarters} series={topFiveDepartments} />
```

### セルの値を、色の濃さだけで示さない

決まり：`CHART-020`、検査：`review`

2つの軸の組み合わせごとの量を、`div` の背景の濃さだけで並べて示さない。段の差は3:1に届かず、色の見分けにくい人や、白黒で印刷した人には大小が読み取れない。読み上げでも値が伝わらない。[`HeatmapChart`](../components/heatmap-chart.md) を使い、セルの値、ツールチップ、値の表で同じ値を読めるようにする。

```tsx
// NG：背景の濃さだけで量を示し、値も表もない
<div className="grid grid-cols-8 gap-1">
  {cells.map(cell => <div key={cell.id} className={cell.value > 30 ? "bg-chart-1" : "bg-muted"} />)}
</div>

// OK
<HeatmapChart label="曜日と時間帯ごとの問い合わせ" description="…" labels={hours} series={days} unit="件" valueLabel="問い合わせの数" />
```
