# スライダー

決まった範囲の中から、だいたいの値を選ぶときは、`Slider` で置く。プレビューの倍率、音量、1ページに出す件数のように、動かしながら結果を見て決める値に使う。ネイティブの `<input type="range">`（`role="slider"`）で作り、矢印キー、PageUpとPageDown、HomeとEndでの操作と、`min`、`max`、`step` の扱いは、ブラウザに任せる。2つのつまみで範囲を指定する形は作らない。

状態は使う側で持つ。今の値を `value` に渡し、`onChange` で受け取った値を返す。名前は、`Label` の `htmlFor` に `Slider` の `id` を渡して結ぶか、`Field` に入れる。見えるラベルを置けないときは、`aria-label` を付ける。どれもないときは、開発時に `console.warn` で1回だけ知らせる。

今の値は、溝の右に、単位を付けて出す（「40%」「16 px」「20件」）。同じ文字を `aria-valuetext` にも渡し、読み上げでも単位まで伝える。見える値の表示は `aria-valuetext` と同じことを言うので、読み上げからは外す。値の表示の幅は、`min` と `max` の文字の長いほうで保ち、値が変わっても溝の幅を揺らさない。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 数値 | 今の値 |
| `onChange` | `(value: number) => void` | つまみを動かしたとき（押す、ドラッグする、キーで動かす）に、動かした後の値で呼ぶ |
| `min`、`max`、`step` | 数値 | いちばん小さい値、いちばん大きい値、刻み。省いたときは0、100、1 |
| `unit` | 文字列 | 値の単位（`%`、`px`、`件`）。値の表示と `aria-valuetext` の両方に付ける。英字で始まる単位だけ、数値との間に半角スペースを入れ、記号と日本語の助数詞は続けて書く（[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」）。数値は3桁ごとに区切る |
| `disabled` | `true`、`false` | 動かせなくする。ネイティブの `disabled` にし、全体を薄くする |
| `id`、`name`、`aria-label`、`aria-labelledby` | `input` の標準の属性 | 名前を付ける。`name` を渡すと、フォームでも値を送る |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。溝は、外側の幅から値の表示を引いた分に伸びる |

```tsx
const [zoom, setZoom] = useState(100);

<div className="space-y-2">
  <Label htmlFor="preview-zoom">プレビューの倍率</Label>
  <Slider id="preview-zoom" value={zoom} onChange={setZoom} min={25} max={200} step={5} unit="%" />
</div>

// Field に入れると、ラベルと補足の説明を結ぶ
<Field id="page-size" label="1ページに出す件数" description="10件ごとに選べます。">
  <Slider value={pageSize} onChange={setPageSize} min={10} max={100} step={10} unit="件" />
</Field>
```

## スライダーの作り方

ネイティブの `<input type="range">` の既定の見た目を `appearance-none` で外し、つまみだけをブラウザごとの擬似要素（Chrome と Safari は `::-webkit-slider-thumb`、Firefox は `::-moz-range-thumb`）で描く。

- つまみの箱は44×44px（`size-11`）にし、押せる範囲を取る。12pxの透明な枠（`border-12`）の内側だけに色を塗り（`bg-clip-padding`）、見た目は20pxの円にする。円は `bg-background` で塗り、`primary` の2pxの輪で縁取る。擬似要素には Tailwind の `box-sizing` の初期設定が効かないので、`box-border` を付ける
- フォーカスの輪は、`outline` を内側へずらし（`-outline-offset-10`）、見た目の円の2px外に `ring` の色で描く。`outline` は角の丸みに沿うので、円の輪になる
- 溝（`::-webkit-slider-runnable-track`、`::-moz-range-track`）と、Firefox の済んだ量（`::-moz-range-progress`）は透明にし、見た目の溝は `input` の後ろに重ねた要素で描く。つまみの箱が見た目より12pxずつ大きいので、擬似要素の溝に色を塗ると、端でつまみの外に溝や済んだ量がはみ出すためである
- 見た目の溝は、つまみの円の端（左右12px）から描き、高さ8px（`h-2`）、`rounded-full` にする。溝は `bg-muted`、済んだ量は `bg-primary` で、つまみの中心まで塗る（`Progress` と同じ色）。ダークモードでは `input` と `primary` の明るさがほぼ同じで、溝と済んだ量の境目が見えないため、溝に `bg-input` は使わない。`input` の高さは44px（`h-11`）にし、溝の上下も押せるようにする

## 禁止事項

### 正確な値を入れる項目にスライダーを使わない

決まり：`COMPONENTS-039`、検査：`review`

金額や数量のように、決まった1つの値を入れる項目に、スライダーだけを置かない。つまみを1刻みずつ合わせるのは手間がかかり、範囲が広いと狙った値に止められない。正確な値は、数値を打ち込める入力欄で受け取る。スライダーは、動かしながら結果を見て決める、だいたいの値に使う。

```tsx
// NG：1円単位の金額を、スライダーで合わせさせる
<Field id="amount" label="請求する金額">
  <Slider value={amount} onChange={setAmount} min={0} max={1000000} unit="円" />
</Field>

// OK：正確な値は、打ち込める入力欄で受け取る
<Field id="amount" label="請求する金額">
  <Input type="number" inputMode="numeric" min={0} value={amount} onChange={event => setAmount(event.currentTarget.valueAsNumber)} />
</Field>

// OK：動かしながら見て決める値は、スライダーで置く
<Field id="preview-zoom" label="プレビューの倍率">
  <Slider value={zoom} onChange={setZoom} min={25} max={200} step={5} unit="%" />
</Field>
```

### 単位を見える文字にだけ書かない

決まり：`COMPONENTS-040`、検査：`review`

値の単位を、ラベルや、スライダーの横に置いた文字にだけ書かない。読み上げでは数値だけが伝わり、「40」が40%なのか40件なのか分からない。単位は `unit` に渡し、値の表示と `aria-valuetext` の両方に付ける。

```tsx
// NG：単位を、横に置いた文字にだけ書く
<div className="flex items-center gap-2">
  <Slider value={zoom} onChange={setZoom} min={25} max={200} aria-label="プレビューの倍率" />
  <span>%</span>
</div>

// OK：単位を unit に渡す。読み上げでも「40%」と伝わる
<Slider value={zoom} onChange={setZoom} min={25} max={200} unit="%" aria-label="プレビューの倍率" />
```
