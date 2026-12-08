# グラフの部品

`BarChart` と `LineChart` は、同じ props を受け取る。`includeZero` だけは `LineChart` だけが受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `label` | 文字列 | グラフの名前。図の上に出し、図と値の表の名前にする |
| `description` | 文字列 | グラフが伝える要点を1〜2文で書く。図の種類の説明にしない（[chart/reading.md](../chart/reading.md) の CHART-004） |
| `labels` | 文字列の配列 | 項目の軸に並べる項目の名前（「4月」など） |
| `series` | `{ name, values }` の配列 | 系列。5つまで。`values` は `labels` と同じ順・同じ数で並べ、値のない項目は `null` にする |
| `unit` | 文字列 | 値の単位（「件」「%」「MB」）。値の書き方は部品が [writing.md](../writing.md) に合わせて決める |
| `valueLabel` | 文字列 | 値の軸の名前。単位があれば「問い合わせの数（件）」の形で、図の左上に出す |
| `categoryLabel` | 文字列 | 項目の軸の名前。値の表の1列目の見出しにする。省いたときは「項目」 |
| `emptyMessage` | 文字列 | 値が1つもないときの文。データがまだないときと、絞り込みの結果が0件のときで書き分ける。省いたときは「まだデータがありません。」 |
| `height` | 数値（px） | 図の高さ。省いたときは240。幅は置いた場所に合わせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `tableToggle` | 真偽値 | 「表で見る」ボタンを出すか。省いたときは `true`。`false` にすると、ボタンを出さず図だけを出し続ける。値の表は、見られない人のために sr-only で残したままにする（[chart/reading.md](../chart/reading.md) の CHART-004） |
| `title` | 真偽値 | 図の上の名前（`label`）と要点の説明（`description`）を見た目に出すか。省いたときは `true`。`false` にすると見た目からは消すが、`figure` の `aria-labelledby`・`aria-describedby` へは結んだまま、sr-only で読み上げに残す（[chart/reading.md](../chart/reading.md) の CHART-004） |
| `includeZero` | 真偽値 | `LineChart` だけが受け取る。値の軸を0から始めるか。省いたときは `true`。`false` にすると値の範囲に合わせて0より上から始め、端の目盛りの線に省略の印を付ける。量ではなく変化の形を読ませたいときだけに使う（[chart/axis.md](../chart/axis.md) の CHART-003） |
| `emphasis` | 文字列 | `BarChart`、`LineChart`、`AreaChart` が受け取る。強調したい系列の名前（`series` の `name` と一致させる）。指定すると、その系列だけ通常の色・線の種類・印で描き、ほかの系列は実線のグレー（`muted-foreground`）にする。系列は、「伝えたい1系列の話」を示す主役と、沈めてよい背景とに分かれるので、グレーにした系列どうしは、線の種類や模様で互いを見分けさせなくてよい。凡例・ツールチップ・値の表は、系列の数によらず全系列分出す。一致する系列がなければ、強調なしと同じに描く |

```tsx
<BarChart
  label="窓口ごとの問い合わせ"
  description="どの月もメールがいちばん多く、チャットは6月から増えています。"
  labels={["4月", "5月", "6月"]}
  series={[
    { name: "メール", values: [80, 112, 140] },
    { name: "チャット", values: [10, 30, 51] },
  ]}
  unit="件"
  valueLabel="問い合わせの数"
  categoryLabel="月"
/>

<LineChart
  label="月ごとの容量"
  description="画像の容量が増え続けていて、9月に文書の容量を超えました。"
  labels={months}
  series={[
    { name: "文書", values: documents },
    { name: "画像", values: images },
  ]}
  unit="GB"
  valueLabel="使っている容量"
  categoryLabel="月"
/>
```

## 強調表示（emphasis）

系列が複数ある `BarChart`、`LineChart`、`AreaChart` で、「この系列が伸びた／下がった」という1系列のストーリーを伝えたいときは、`emphasis` に系列の名前を渡す。

```tsx
<LineChart
  label="種類ごとの容量"
  description="画像の容量だけが、増え続けています。"
  labels={months}
  series={[
    { name: "文書", values: documents },
    { name: "画像", values: images },
    { name: "動画", values: videos },
  ]}
  unit="GB"
  valueLabel="使っている容量"
  categoryLabel="月"
  emphasis="画像"
/>
```

## 表への切り替えと名前・説明の表示（tableToggle・title）

「表で見る」のボタンや、図の上の名前・説明が、画面の作りの中で不要なとき（ダッシュボードに小さく並べる、名前を外側の見出しで出しているときなど）は、`tableToggle` と `title` をそれぞれ `false` にする。見た目から消すだけで、値の表そのものと `figure` の `aria-labelledby`・`aria-describedby` は残すので、読み上げでは名前・説明・値の表のどれも読める（CHART-004）。

```tsx
<BarChart
  label="窓口ごとの問い合わせ"
  description="どの月もメールがいちばん多く、チャットは6月から増えています。"
  labels={["4月", "5月", "6月"]}
  series={[{ name: "メール", values: [80, 112, 140] }]}
  unit="件"
  valueLabel="問い合わせの数"
  categoryLabel="月"
  tableToggle={false}
  title={false}
/>
```

## 基準値からの発散（BarChart の diverging）

ゼロや基準値に対する正負の大きさ（増減の内訳、Likertスケールのアンケート結果の賛成/反対など）は、`BarChart` に `diverging` を渡して描く。系列は1つにする（2つ以上を渡すと、1つ目の系列だけを発散で描き、残りはいつもどおり描く。開発時に知らせる）。

| props | 値 | 決まり |
| --- | --- | --- |
| `diverging` | 真偽値 | `BarChart` だけが受け取る。true にすると、基準値（`baseline`）より大きい値を `chart-2`（ブルー）、小さい値を `chart-3`（オレンジ）で塗り分け、棒を基準値から伸ばす |
| `baseline` | 数値 | `diverging` が true のときの基準値。省いたときは0。0以外を指定すると、基準の位置に破線の線を引く |

```tsx
<BarChart
  label="設問ごとの賛否の差"
  description="設問2だけ、反対が賛成を上回っています。"
  labels={["設問1", "設問2", "設問3"]}
  series={[{ name: "賛成 - 反対", values: [32, -12, 8] }]}
  unit="pt"
  valueLabel="賛成と反対の差"
  categoryLabel="設問"
  diverging
/>
```
