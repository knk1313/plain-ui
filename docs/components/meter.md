# メーター

容量の使用量、点数、使える量の残りのような、決まった範囲の中の量を、棒で示す。`Meter` で置く。ネイティブの `<meter>` で作り、値と範囲は読み上げにもそのまま伝わる（`role="meter"`）。棒の太さ、溝の色（`bg-muted`）、角（`rounded-full`）は `Progress` とそろえる。

処理の進み具合には使わない。アップロードや書き出しのように、時間とともに終わりへ近づくものは `Progress` で示す（[プログレス](./progress.md)）。`Meter` の値は、終わりへ進むものではなく、今の量である。

| 示すもの | 部品 |
| --- | --- |
| 処理の進み具合（済んだ量と全体の量） | `Progress` |
| 範囲の中の今の量（容量、点数、残りの量） | `Meter` |

`low`、`high`、`optimum` のどれかを渡すと、値が良い範囲、注意の範囲、悪い範囲のどれにあるかを、棒の色と、棒の右の文字の両方で示す。色だけでは、色の見分けにくい人に伝わらないためである。範囲の決め方は、ネイティブの `<meter>` と同じにする。

| `optimum` の位置 | 良い範囲 | 注意の範囲 | 悪い範囲 |
| --- | --- | --- | --- |
| `low` より小さい（少ないほど良い：容量の使用量） | `low` より小さい | `low` 以上、`high` 以下 | `high` より大きい |
| `high` より大きい（多いほど良い：点数、残りの量） | `high` より大きい | `low` 以上、`high` 以下 | `low` より小さい |
| `low` と `high` の間（真ん中が良い：温度） | `low` 以上、`high` 以下 | それ以外 | なし |

色は、良い範囲を `success-solid`、注意の範囲を `warning-solid`、悪い範囲を `danger-solid` で塗り、範囲の文字を同じくくりの `-text` の色で書く。範囲を渡さないときは、棒を `primary` で塗り、範囲の文字を出さない。

棒の右には、値の文字を出す。省いたときは範囲の中の割合（「76%」）を出し、`valueText` を渡すと、その文字（「38.2 GB / 50 GB」）を出す。見える値の文字は、読み上げからは外し（`aria-hidden`）、同じ内容を棒に持たせる。割合を出す既定のときは、棒の値（割合）がそのまま読まれる。`valueText` を渡したときは、棒に `aria-valuetext` で同じ文字を付け、単位と全体の量（「GB」「50 GB」）まで読ませる。棒の数値だけでは「38.2」としか伝わらないためである。範囲の文字は、`aria-describedby` で棒に結び、値に続けて読ませる。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 数値 | 今の量。`min` より小さい値と `max` より大きい値は、端に寄せて描く |
| `min`、`max` | 数値 | 範囲の最小と最大。省いたときは0と100 |
| `low`、`high` | 数値 | 「低い」「高い」とみなす境目 |
| `optimum` | 数値 | いちばん良い値。`low` より小さければ少ないほど良く、`high` より大きければ多いほど良い |
| `valueText` | 文字列 | 棒の右に出す値の文字。棒の `aria-valuetext` にもなり、読み上げでもこの文字を読む。単位と全体の量を書く。省いたときは割合を出す |
| `levelLabels` | `{ good?, fair?, poor? }` | 範囲の文字。省いたときは「良い」「注意」「悪い」。「空きあり」「残りわずか」「ほぼ満杯」のように、何が良いのかを書くとよい |
| `id`、`aria-label`、`aria-labelledby` | `meter` の標準の属性 | 名前を付ける。`<Label htmlFor>` には `id` を渡す。名前のない棒を描くと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。棒は、外側の幅いっぱいに伸びる |

```tsx
<div className="space-y-2">
  <Label htmlFor="storage">ストレージの使用量</Label>
  <Meter
    id="storage"
    value={38.2}
    max={50}
    low={35}
    high={45}
    optimum={0}
    valueText="38.2 GB / 50 GB"
    levelLabels={{ good: "空きあり", fair: "残りわずか", poor: "ほぼ満杯" }}
  />
</div>
```

## メーターの作り方

ネイティブの `<meter>` の既定の見た目を外し（`appearance-none`）、Chrome と Safari は `::-webkit-meter-bar` と `::-webkit-meter-*-value` に、Firefox は要素と `::-moz-meter-bar` に描く。ブラウザーは、範囲ごとに別の擬似要素（`optimum`、`suboptimum`、`even-less-good`）へ色を塗り分けるが、部品は、どの擬似要素にも、部品が計算した範囲の色を塗る。文字の範囲と色の範囲を同じ計算から決め、境目の値でずれないようにするためである。

## 禁止事項

### 処理の進み具合に `Meter` を使わない

決まり：`COMPONENTS-113`、検査：`review`

アップロードや書き出しの進み具合を、`Meter` で示さない。読み上げで「メーター」と読まれ、終わりへ進む処理であることが伝わらない。処理の進み具合は `Progress` で示す。

```tsx
// NG
<Meter aria-label="報告書.pdf をアップロード中" value={64} />

// OK
<Progress aria-label="報告書.pdf をアップロード中" value={64} showValue />
```

### 範囲を棒の色だけで示さない

決まり：`COMPONENTS-114`、検査：`review`

容量が残りわずかなことや、点数が低いことを、棒の色を変えるだけで示さない。色の見分けにくい人と、読み上げを使う人に伝わらない。`low`、`high`、`optimum` を `Meter` に渡し、範囲の文字を出す。

```tsx
// NG：Progress の色を変えて、残りわずかを示す
<Progress value={92} aria-label="容量" />

// OK
<Meter value={46} max={50} low={35} high={45} optimum={0} aria-label="容量" />
```
