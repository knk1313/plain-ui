# 数値フィールド

部数、金額、容量の上限のような、量を表す数値の入力には `NumberField` を使う。入力欄の右に、減らすボタンと増やすボタンを置き、単位があれば値の後ろに出す。枠線、フォーカス、無効、エラーの見た目は `Input` とそろえる。ラベルとエラーは、`Input` と同じく `Field` で結び付ける。

郵便番号、電話番号、確認のコードのような、数字で書くが量ではない値には使わない。増やしたり減らしたりする意味がなく、桁区切りも付けない。これらは `Input` に `inputMode="numeric"` を付けて入力する（[入力欄](./input.md)）。

値は3桁ごとに「,」で区切って出し、小数は `step` の桁までの、必要な桁だけを出す（[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」）。入力中は、打った文字をそのまま残す。全角の数字、全角のマイナス、桁区切りの「,」を含めて打っても読む。

値は、入力欄から離れたとき、Enter キーを押したとき、増減のボタンと矢印キーで動かしたときに確定し、`onChange` で知らせる。1文字打つごとには知らせない。確定するときに、`min` と `max` の中に収め、`min`（なければ0）から数えた `step` の刻みにそろえる。文字を変えずに離れたときは、`value` に渡した値が範囲や刻みから外れていても、書き換えない。読めない文字を打って離れたときは、前の値に戻す。空にして離れたときは `null` を知らせる。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 数値、`null` | 値。空のときは `null`。省いたときは、部品の中に持つ |
| `defaultValue` | 数値、`null` | `value` を省いたときの初めの値 |
| `onChange` | `(value: number \| null) => void` | 値が確定したときに呼ぶ。確定した値と同じなら呼ばない |
| `min`、`max` | 数値 | 最小と最大の値。省いたときは、その側の限りなし。端の値では、そちらへ動かすボタンを押せなくする |
| `step` | 数値 | 増減のボタンと矢印キーで動かす幅。小数の桁も、この値の桁にそろえる。省いたときは `1` |
| `unit` | 文字列 | 値の後ろに出す単位（「円」「部」「%」「GB」）。読み上げでは値に続けて読む。英字で始まる単位の記号は値との間に半角スペースを入れ（「12.5 GB」）、「%」と日本語の助数詞は続ける（「75%」「3部」） |
| `buttons` | `end`、`sides` | 増やす・減らすボタンの置き場所。省いたときは `end` で、入力欄の右に2つ並べる。`sides` にすると、カウンターの形になる（下の「カウンター」） |
| `name` | 文字列 | フォームで送る名前。区切りも単位も付けない数値（`12800`）を送る |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。入力欄ではなく、増減のボタンを含む外側の要素に付く |

`id`、`disabled`、`readOnly`、`required`、`placeholder`、`aria-*` のような `input` の標準の属性は、入力欄にそのまま渡す。`type`、`inputMode`、`role` は部品が決めるので受け取らない。

キーボードでは、次のキーで値を動かす。

| キー | 動き |
| --- | --- |
| ↑、↓ | `step` だけ増やす、減らす |
| PageUp、PageDown | `step` の10倍だけ増やす、減らす |
| Home、End | `min`、`max` にする（渡したときだけ） |
| Enter | 打った値を確定する。フォームの送信は止めない |

```tsx
<Field id="copies" label="部数" required error={error}>
  <NumberField
    min={1}
    max={99}
    unit="部"
    value={copies}
    onChange={value => {
      setCopies(value);
      if (error) setError(validateCopies(value));
    }}
    onBlur={() => setError(validateCopies(copies))}
  />
</Field>

<Field id="budget" label="予算">
  <NumberField name="budget" min={0} step={1000} unit="円" defaultValue={128000} />
</Field>
```

## カウンター

人数、個数、部数のように、小さな数をボタンで1つずつ動かすことが多い欄は、`buttons="sides"` でカウンターの形にする。減らすボタンを左、増やすボタンを右に置き、値を真ん中に寄せる。欄の幅は、値と単位の分だけにする（広げたいときは `className` で幅を渡す）。別の部品は作らない。打って入れる、矢印キーで動かす、端の値でボタンを押せなくする、読み上げといった振る舞いは、`NumberField` と同じにするためである。

```tsx
<Field id="guests" label="人数">
  <NumberField buttons="sides" min={1} max={10} unit="人" value={guests} onChange={setGuests} />
</Field>
```

## 数値フィールドの作り方

ネイティブの `<input type="number">` は使わず、`type="text"` の入力欄に `role="spinbutton"` を付け、WAI-ARIA の Spinbutton パターンで作る。`type="number"` には、次の足りない所がある。

| 確かめたこと | `type="number"` | `NumberField` |
| --- | --- | --- |
| 桁区切り | 出せない。`12800` のまま描く。Chromeでは「,」を打っても捨てる | 3桁ごとに「,」で区切る。「,」を打っても読む |
| ホイールでの誤変更 | Chromeでは、フォーカスのある欄の上でホイールを回すと値が変わる。フォームをスクロールしようとして、気づかずに値を変えてしまう | ホイールでは値を変えない |
| 全角数字 | Chromeは半角に直すが、ブラウザーによっては読めない値として空（`""`）になり、空と読めない値の区別がつかない | 部品が全角を半角にそろえて読む。読めなければ前の値に戻す |
| 増減のボタン | ブラウザーの小さな上下の矢印で、44pxに届かない。スマートフォンでは出ない | 44×44pxのボタンを、どの画面でも出す |
| 単位 | 欄の中に出せない | 値の後ろに出し、読み上げにも含める |

最小・最大・刻みと、矢印キーで動かす振る舞いは、`type="number"` にある分を部品で作り直す。スマートフォンのキーボードは `inputMode` で選ぶ。`min` が0以上なら数字のキーボード（小数の刻みなら小数点付き）にし、負の数を入れられるときは、マイナスの記号を打てる文字のキーボードにする。

増減のボタンは、Spinbutton パターンのとおり Tab の順に入れない（`tabIndex={-1}`）。キーボードでは矢印キーで動かす。押しても入力欄からフォーカスを奪わず、スマートフォンでキーボードを開かない。ボタンは `aria-controls` で入力欄を指す。

読み上げには、`aria-valuenow`、`aria-valuemin`、`aria-valuemax` と、区切りと単位を付けた `aria-valuetext`（「128,000円」）を渡す。見た目の単位は `aria-hidden` にし、二重に読ませない。

増減のボタンは、枠の内側の高さに合わせて入力欄の右に並べ、入力欄との境目に線を1本引く。カウンター（`sides`）では、減らすボタンを入力欄の前に、増やすボタンを後ろに描き、見た目の順と読み上げの順をそろえる。押せる範囲は、見えない領域で上下に枠線の分を広げ、44×44pxにする。

## 禁止事項

### 量を入れる欄に `type="number"` を使わない

決まり：`COMPONENTS-029`、検査：`lint:markup`

部数や金額のような量を入れる欄を、ネイティブの `<input type="number">` で作らない。桁区切りを出せず、フォーカスのある欄の上でホイールを回すと気づかずに値が変わり、増減のボタンが44pxに届かない。`NumberField` を使う。

```tsx
// NG
<input id="budget" type="number" min={0} step={1000} />

// OK
<NumberField id="budget" min={0} step={1000} unit="円" />
```

### 単位を値の文字に含めない

決まり：`COMPONENTS-030`、検査：`review`

単位を、入力欄の値やプレースホルダに書き込まない。利用者が単位まで打つのか分からず、「128,000円」のような文字を数値として読めない。単位は `unit` で値の後ろに出す。

```tsx
// NG
<Input id="budget" defaultValue="128,000円" />
<NumberField id="budget" placeholder="円" />

// OK
<NumberField id="budget" unit="円" defaultValue={128000} />
```

### 桁の大きい値の欄をカウンターにしない

決まり：`COMPONENTS-116`、検査：`review`

金額や容量のように、桁が大きく、打って入れることが多い欄を、カウンター（`buttons="sides"`）にしない。欄の幅が値の分しかなく、桁の多い値が欠けて見え、ボタンで1つずつ動かしても目的の値に届かない。カウンターは、人数や個数のような小さな数の欄に使う。

```tsx
// NG
<NumberField id="budget" buttons="sides" min={0} step={1000} unit="円" />

// OK
<NumberField id="budget" min={0} step={1000} unit="円" />
<NumberField id="guests" buttons="sides" min={1} max={10} unit="人" />
```
