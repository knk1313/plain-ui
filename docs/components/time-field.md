# 時刻フィールド

会議の開始の時刻や通知を送る時刻のような、時と分の入力は、`TimeField` で置く。`TimeField` は、ネイティブの `<input type="time">` に、`Input` と同じ枠線、フォーカス、無効、エラーの見た目を付けただけの部品である。ラベル、エラー、補足の説明は、`Input` と同じく `Field` で結び付ける。

値は、`"14:05"` の形（`HH:mm`）の文字列で受け渡す。`step` を60より小さくしたときだけ、`"14:05:30"` の形（`HH:mm:ss`）になる。入力の途中や空のときは、空の文字列になる。

画面に出る時刻の書き方（24時間か、午前と午後か）は、ブラウザーかOSの言語の設定で決まり、部品からは変えられない。日本語の環境では「14:05」のように24時間で出ることが多いが、ブラウザーとOSの組み合わせや言語の設定によっては、「午後 2:05」のように午前と午後で出る。この部品では、それをそのまま受け入れる。24時間で出すために、自作の入力に替えたり、入力欄の書き方を上書きしたりはしない。入力の値（`value`）は、どの環境でも「14:05」の24時間の形で受け取れるので、保存と検証には影響しない。補足の説明やエラーの文言では、[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」に従い、24時間で書く。

右端の時計のアイコンは、ブラウザーが描く。色は `tokens.css` の `color-scheme` でモードに合わせて変わり、ダークでは明るい色になる。押せない状態のときは、ブラウザーがアイコンを隠す。

| props | 値 | 決まり |
| --- | --- | --- |
| `value`、`defaultValue` | 文字列 | `"14:05"` の形の時刻。まだ入力していないときは空の文字列 |
| `onChange` | `(event) => void` | 時刻が変わったときに呼ぶ。`event.target.value` に、上の形の文字列が入る |
| `min`、`max` | 文字列 | 選べる最初と最後の時刻（`"09:00"`）。範囲の外の時刻も入力はでき、`validity` が範囲の外を示す |
| `step` | 秒の数値 | 刻み。省いたときは60（1分）。`900` で15分の刻みになる。刻みに合わない時刻も入力はでき、`validity.stepMismatch` が示す。60より小さくすると、秒の欄が出る |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`name`、`required`、`disabled`、`aria-*` のような `input` の標準の属性は、そのまま受け取る。`type` は受け取らない。

`min`、`max`、`step` は、入力を止めない。範囲の外や刻みに合わない時刻は、入力欄から離れたときに `validity` で確かめ、`Field` の `error` で、どう直せばよいかを書いて知らせる（[form/validation-timing.md](../form/validation-timing.md)）。選べる範囲と刻みは、補足の説明でも書く。

```tsx
const [time, setTime] = useState(meeting.startTime);
const [error, setError] = useState<string>();

// ブラウザーの validity から、どう直せばよいかを書いたエラーを決める
const validate = ({ validity }: HTMLInputElement) => {
  if (validity.valueMissing || validity.badInput) return "開始の時刻を入力してください。";
  if (validity.rangeUnderflow || validity.rangeOverflow) return "9:00から18:00の間で入力してください。";
  if (validity.stepMismatch) return "15分単位で入力してください（例：14:15）。";
  return undefined;
};

<Field id="meeting-time" label="開始の時刻" required error={error} description="9:00から18:00の間で、15分単位で入力してください。">
  <TimeField
    min="09:00"
    max="18:00"
    step={900}
    value={time}
    onChange={e => {
      setTime(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す（form.md）
      if (error) setError(validate(e.target));
    }}
    onBlur={e => setError(validate(e.target))}
  />
</Field>
```

## 時刻フィールドの作り方

時と分の入力は、ネイティブの `<input type="time">` で足りるため、自作しない（[components/focus.md](./focus.md) の「フォーカスを動かす部品の作り方」と同じく、ブラウザーが持つ機能に任せる）。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 時、分、秒、午前と午後の欄の移動。数字の入力と、上下の矢印キーでの増減。時刻を選ぶ一覧と時計のアイコン。モードに合わせたアイコンの色（`color-scheme`）。時刻の書き方（言語の設定）。`min`、`max`、`step`、`required` の検証（`validity`）。スマートフォンでの時刻の選び方 |
| 部品で付ける | `Input` と同じ枠線、フォーカスの輪、無効、エラーの見た目と、44pxの高さ。iOSのSafariが中央に寄せる値を、左に寄せること |
| 作らない | 時と分を別々の `Select` や入力欄に分けた自作の入力。時刻の書き方を24時間に固定すること（ネイティブの入力では変えられない）。日付と時刻を1つで入れる入力（`datetime-local`）。時刻の範囲（開始と終了）を1つで選ぶ入力 |

## 禁止事項

### 時刻の入力を自作しない

決まり：`COMPONENTS-033`、検査：`review`

時と分の入力を、`type="text"` の入力欄や、時と分の `Select` を並べて自作しない。欄の移動、矢印キーでの増減、スマートフォンでの選び方、読み上げを、画面ごとに作り直すことになり、場所ごとにばらつく。`TimeField` を使う。

```tsx
// NG
<Input placeholder="14:05" />
<Select aria-label="時">{hours.map(h => <option key={h}>{h}</option>)}</Select>
<Select aria-label="分">{minutes.map(m => <option key={m}>{m}</option>)}</Select>

// OK
<Field id="meeting-time" label="開始の時刻">
  <TimeField />
</Field>
```

### 選べる時刻の範囲を、属性だけで伝えない

決まり：`COMPONENTS-034`、検査：`review`

`min`、`max`、`step` を付けただけで、選べる範囲と刻みを伝えたことにしない。ネイティブの時刻の入力は、範囲の外の時刻も入力でき、何も知らせない。範囲と刻みを補足の説明に書き、合わない時刻は、入力欄から離れたときにエラーで知らせる。

```tsx
// NG：範囲の外の時刻を入れても、送信するまで何も伝わらない
<Field id="meeting-time" label="開始の時刻">
  <TimeField min="09:00" max="18:00" step={900} />
</Field>

// OK
<Field id="meeting-time" label="開始の時刻" error={error} description="9:00から18:00の間で、15分単位で入力してください。">
  <TimeField min="09:00" max="18:00" step={900} onBlur={e => setError(validate(e.target))} />
</Field>
```
