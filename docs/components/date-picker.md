# 日付ピッカー

フォームで日付を1つ入力する欄は、`DatePicker` で置く。日付を打ち込むか、入力欄の右端のボタン（カレンダーから選ぶ）で開くカレンダーから選ぶ。カレンダーは [日付カレンダー](./calendar.md) の `Calendar` を使い、ポップオーバーで入力欄の真下に出す。

選択は使う側で持つ。保存した日付を `value` に渡し、`onChange` で受け取った日付を保存する。日付は `Date` で受け渡し、時刻は見ない。打ち込んでいる途中の文字だけを部品の中に持つ。

## 打ち込める形

年、月、日の順に書いた形を読む。年は4桁、月と日は1桁か2桁で書く。全角の数字と記号も読む。

| 形 | 例 |
| --- | --- |
| `/`、`-`、`.` で区切る | `2026/12/1`、`2026-12-01`、`2026.12.1` |
| 年、月、日で区切る | `2026年12月1日`（最後の「日」は省いてよい） |
| 区切らずに8桁で書く | `20261201` |

読めた日付は、部品から離れたときに「2026年12月1日」の形に書き直す。画面のほかの場所の日付と書き方をそろえるためである（[writing/date-and-number.md](../writing/date-and-number.md#日付の書き方を混ぜない) の「日付の書き方を混ぜない」）。読めない文字は、直せるようにそのまま残す。

打ち込める形は、`Field` の `description` に書く（「2026/12/1 のように、年、月、日の順に入力します。」）。プレースホルダだけに書かない（[form/placeholder.md](../form/placeholder.md)）。

## エラー

打ち込んだ文字を確かめるのは部品で、エラーを出す時機を決めるのは使う側である。部品は、文字が変わるたびに `onChange` を呼び、日付として読めない文字や、選べる範囲の外の日付のときは、日付を `null` にし、どう直せばよいかの文を2つ目の引数で渡す。使う側は、この文を `Field` の `error` に渡す時機を、[form/validation-timing.md](../form/validation-timing.md) と [form/clearing-errors.md](../form/clearing-errors.md) に沿って決める。離れたときに出し、エラーが出ている間だけ、打ち込むたびに確かめ直す。

| 打ち込んだ文字 | `onChange` の引数 | 渡すエラーの文 |
| --- | --- | --- |
| 空 | `null` | なし。必須かどうかは使う側で確かめる |
| 読めない形（`12/1`、`2026/13/1`） | `null`、エラーの文 | 日付は、2026/11/30 のように、年、月、日の順に入力してください。（例は今日の日付） |
| その月にない日（`2027/2/29`） | `null`、エラーの文 | 2027年2月は28日までです。 |
| `min` より前 | `null`、エラーの文 | 2026年12月1日以降の日付を入力してください。（`max` もあれば、2026年12月1日から2027年3月31日までの日付を入力してください。） |
| `max` より後 | `null`、エラーの文 | 2027年3月31日以前の日付を入力してください。 |
| 読めて範囲の中 | その日の `Date` | なし |

`onBlur` は、入力欄、カレンダーを開くボタン、開いたカレンダーのどれからも、フォーカスが外へ出たときに呼ぶ。入力欄からボタンへ移っただけでは呼ばない。入力欄の `blur` で確かめると、カレンダーを開こうとしただけで、まだ選んでいない必須のエラーが出るためである。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | `Date`、`null` | 選んだ日。まだ選んでいないときと、打ち込んだ文字が読めないときは `null` |
| `onChange` | `(date: Date \| null, error?: string) => void` | 文字が変わったときと、カレンダーで日を選んだときに呼ぶ。読めない文字と範囲の外の日付では、`date` を `null` にし、`error` にエラーの文を渡す。かな漢字の変換中は呼ばず、確定してから呼ぶ |
| `onBlur` | `() => void` | 部品の全体からフォーカスが外へ出たときに呼ぶ。入力を確かめる時機に使う |
| `min`、`max` | `Date` | 選べる最初の日と最後の日。カレンダーでは押せなくし、打ち込むとエラーにする。選べる範囲は、`Field` の `description` にも書く |
| `weekStartsOn` | `0`、`1` | カレンダーの週の始まりの曜日。`Calendar` と同じく、1つのアプリの中で混ぜない |
| `name` | 文字列 | フォームで、選んだ日を `2026-12-01` の形で送る名前（`<input type="date">` の値と同じ形）。打ち込んだ文字は送らない。読めないときは空で送る |
| `disabled` | `true`、`false` | 入力欄を押せなくし、ボタンを押してもカレンダーを開かない |
| `aria-label`、`aria-labelledby` | 文字列 | 名前。`Field` で包まないときに付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 入力欄ではなく、ボタンを含む外側の枠に付く |

`required`、`aria-invalid`、`aria-describedby` のような `input` の標準の属性は、そのまま入力欄に渡す。`readOnly` のときは、カレンダーを開くボタンも押せなくする。ラベルとエラーは、`Input` と同じく `Field` で組にする。

```tsx
const [dueDate, setDueDate] = useState<Date | null>(document.dueDate);
// 打ち込んだ文字のエラー。部品から受け取り、出す時機は画面で決める
const [typedError, setTypedError] = useState<string>();
const [error, setError] = useState<string>();
const validate = (date: Date | null, nextError?: string) => nextError ?? (date ? undefined : "期限を入力してください。");

<Field id="due-date" label="期限" required error={error} description="2026/12/1 のように、年、月、日の順に入力します。2026年12月1日から選べます。">
  <DatePicker
    name="dueDate"
    value={dueDate}
    min={new Date(2026, 11, 1)}
    onChange={(date, nextError) => {
      setDueDate(date);
      setTypedError(nextError);
      // エラーが出ている間だけ、打ち込むたびに確かめ直す
      if (error) setError(validate(date, nextError));
    }}
    onBlur={() => setError(validate(dueDate, typedError))}
  />
</Field>
```

## 日付ピッカーの作り方

ネイティブの `<input type="date">` は、打ち込む欄の区切りと並び、開いたカレンダーの見た目と週の始まりをブラウザが決め、`Calendar` と同じ操作にそろえられない。そのため、`type="text"` の入力欄と `Calendar` を組み合わせて自作する。キーボードの操作と読み上げは、WAI-ARIA Authoring Practices（APG）のDate Picker Dialog Exampleに合わせる。日付は `Date` と `Intl.DateTimeFormat` で扱い、`Temporal` と日付のライブラリは使わない（#65）。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 入力欄の編集と、ラベルとの結び付け。カレンダーの手前の層への表示と、外を押したときに閉じること（Popover API の `popover="auto"` と `popovertarget`）。`Calendar` の中のキーボードの操作 |
| 自作する | 打ち込んだ文字を読むこと（`lib/date.ts` の `parseDate`）と、エラーの文。離れたときに決まった書き方に直すこと。外から `value` が変わったときだけ文字をそろえ、打ち込んでいる途中の文字は書き換えないこと。カレンダーを開くボタンの `aria-haspopup="dialog"`、`aria-expanded`、`aria-controls`。カレンダーを包む `role="dialog"` と、ボタンを名前にする `aria-labelledby`。開いたら、選んだ日（なければ今日）へフォーカスを移すこと。日を選ぶか、Escキーを押したら閉じて、ボタンへフォーカスを戻すこと。部品の全体から離れたときの `onBlur`。フォームで送る隠れた入力欄 |
| 作らない | 年、月、日を別々の欄に分けて打ち込む形、日付の範囲（開始日と終了日）、時刻、打ち込みに合わせてカレンダーを開いたまま動かすこと |

カレンダーは、開いている間だけ描く。開くたびに、選んだ日の月（なければ今月）から始める。前に開いたときに移った月のまま開くと、選んだ日がどこにあるかを探し直すことになる。`Calendar` には、選んだ日を `value` で渡すだけで足り、表示する月を外から渡す props は足していない。

ボタンの名前は「カレンダーから選ぶ」にし、開いたカレンダーの名前にも使う（`Popover` と同じ）。開くとフォーカスが日のボタンへ移り、日の名前は「2026年11月24日」の形なので、何月何日にいるかが読み上げで伝わる。日を選んで閉じたら、入力欄ではなくボタンへフォーカスを戻す。APGと同じ戻し方で、スマートフォンでは入力欄へ戻すとキーボードが開くためである。

カレンダーの面は `Popover` にそろえ、内側の余白は日どうしの間と同じSにする。幅は356pxの `Calendar` に余白と枠を足した374pxで、390pxの画面でも画面の中に収まる。入力欄の枠の真下・左端そろえに置き、下に入りきらなければ上に、横に入りきらなければ枠の中央にそろえて出す。重なり順の `z-` は付けない。

## 禁止事項

### 日付をカレンダーから選ぶだけにしない

決まり：`COMPONENTS-027`、検査：`review`

日付の入力欄を `readOnly` にして、カレンダーから選ぶだけにしない。生年月日や契約の日付のような遠い日付を選ぶには月を何度も移ることになり、手元の書類の日付を写すときも、打ち込むより手間がかかる。`DatePicker` を使い、打ち込んでも選んでも入力できるようにする。

```tsx
// NG：押すとカレンダーが開くだけで、打ち込めない
<Input readOnly value={formatDate(date)} onClick={openCalendar} />

// OK
<Field id="contract-date" label="契約日" description="2026/12/1 のように、年、月、日の順に入力します。">
  <DatePicker value={date} onChange={(next, nextError) => { setDate(next); setTypedError(nextError); }} />
</Field>
```

### 読めない日付を黙って直さない

決まり：`COMPONENTS-028`、検査：`review`

打ち込んだ日付が読めないときや、その月にない日のときに、別の日付に黙って直したり、文字を消したりしない。`new Date(2026, 1, 30)` は3月2日になり、入力した人が気づかないまま違う日付が保存される。文字はそのまま残し、どう直せばよいかをエラーで伝える。

```tsx
// NG：2026/2/30 が、黙って2026年3月2日になる
const [y, m, d] = text.split("/").map(Number);
setDate(new Date(y, m - 1, d));

// OK：読めない文字は残し、onChange の2つ目の引数で受け取ったエラーを出す
<DatePicker value={date} onChange={(next, nextError) => { setDate(next); setTypedError(nextError); }} />
```
