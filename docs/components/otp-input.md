# 確認のコードの入力欄

メールやSMSで届いた確認のコード（ワンタイムパスワード）は、`OtpInput` で入力する。数字を1桁ずつの枠に並べて見せ、何桁を入れるのかと、どこまで入れたのかを分かるようにする。

`OtpInput` の実体は、1つの `<input>` である。見た目の枠は読み上げから外し、入力欄の上に重ねて描く。読み上げでは1つの入力欄として扱われ、ラベルと、入っている値（「482913」）がそのまま伝わる。貼り付けと、スマートフォンのワンタイムコードの自動入力（`autocomplete="one-time-code"`）は、ネイティブのまま全桁に入る。スマートフォンでは数字のキーボードを出す（`inputmode="numeric"`）。

入力した値は、半角の数字だけに直してから `onChange` で知らせる。全角の数字は半角に直し、空白やハイフンのような数字のほかの文字は外し、桁数より後ろは切る。メールから「123 456」や「１２３４５６」を貼り付けても、そのまま入る。かな漢字の変換中は直さず、変換を確定してから直す。

入力と削除は、いつも末尾で行う。カーソルを途中の桁に動かしても、末尾に戻す。途中の桁を直すときは、Backspace キーで消してから打ち直すか、すべてを選んで（Ctrl+A、⌘A）打ち直す。全桁のコードを貼り付けたときは、入っている桁を入れ替える。

フォーカスがあるときは、次に入る桁の枠に、フォーカスの輪を付ける。全桁が入ったら、最後の桁の枠に付ける。

ラベル、エラー、補足の説明は、`Field` で付ける（[field.md](./field.md)）。`Field` が付ける `aria-invalid` と `aria-describedby` は、中の `<input>` に付き、エラーの間は枠線をエラーの色にする。桁数は補足の説明に書く。確かめる時機は [form/validation-timing.md](../form/validation-timing.md) に従い、送信したときと、入力欄から離れたときに確かめる。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | 文字列 | 入力した確認のコード。半角の数字だけで、桁数より長くしない |
| `onChange` | `(value: string) => void` | 値が変わったときに、半角の数字だけに直した値で呼ぶ。直した値が今の値と同じなら呼ばない |
| `length` | 数値 | 桁数。省いたときは `6` |
| `aria-label`、`aria-labelledby` | 文字列 | `Field` で包まないときの名前。`Field` で包むか、どちらかを付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`name`、`disabled`、`onBlur`、`autoFocus` のような `input` の標準の属性は、そのまま受け取る。`type`、`inputMode`、`autoComplete`、`maxLength` は部品が決めるので、受け取らない。

枠は `Input` と同じ高さ（44px）、角の丸み、枠線にし、間をS（8px）で空ける。6桁なら幅は304pxになる。狭い画面で並びが収まらないときは、枠の幅だけを縮める。押せる範囲は枠の並び全体である。

```tsx
const validate = (code: string) => (code.length === 6 ? undefined : "6桁の確認のコードを入力してください。");

<form noValidate onSubmit={event => { event.preventDefault(); setError(validate(code)); }}>
  <Field id="verify-code" label="確認のコード" error={error} description="メールで届いた6桁の数字を入力してください。">
    <OtpInput
      name="code"
      value={code}
      onChange={next => {
        setCode(next);
        // エラーが出ている間だけ、入力中にも確かめ直す（form/validation-timing.md）
        if (error) setError(validate(next));
      }}
      onBlur={() => setError(validate(code))}
    />
  </Field>
  <Button type="submit" variant="primary">確かめる</Button>
</form>
```

## 確認のコードの入力欄の作り方

- 入力欄の文字、カーソル、選んだ範囲の色は透明にし、数字は見た目の枠（`aria-hidden="true"`）に描く
- 枠は入力欄の後ろに置いて上に描き、`pointer-events-none` で押した操作を下の入力欄に通す。ブラウザの自動入力の背景色が、枠を隠さない
- `maxlength` は付けない。付けると、「123-456」のような区切りのある値を貼り付けたときに、数字に直す前にブラウザが切ってしまう。桁数で切るのは、数字に直した後に部品が行う
- 全桁のコードを貼り付けたときは、貼り付けの前に入力欄をすべて選ぶ。貼り付けそのものはブラウザに任せ、`input` のイベントで値を知らせる。`FieldError` が読み上げを戻す `input` のイベントが、貼り付けでも出るようにするためである

## 禁止事項

### 確認のコードを桁ごとの入力欄に分けない

決まり：`COMPONENTS-041`、検査：`review`

確認のコードを、桁の数だけ並べた `<input>` で作らない。読み上げでは、名前のない入力欄が6つ並んだように聞こえ、入れた値も1桁ずつしか伝わらない。貼り付けとワンタイムコードの自動入力が1桁目にしか入らず、フォーカスを桁から桁へ移す処理も自作することになる。1つの入力欄にし、枠は見た目だけで描く。`OtpInput` を使う。

```tsx
// NG
{digits.map((digit, index) => (
  <input key={index} maxLength={1} value={digit} onChange={...} />
))}

// OK
<Field id="verify-code" label="確認のコード">
  <OtpInput value={code} onChange={setCode} />
</Field>
```

### 確認のコードの全角の数字と区切りを、エラーにしない

決まり：`COMPONENTS-042`、検査：`review`

確認のコードに入った全角の数字や、空白、ハイフンを、エラーにして打ち直させない。日本語の入力のまま打った人や、メールから「123 456」を貼り付けた人は、間違えていないのに叱られる。半角の数字に直して受け取る。`OtpInput` は、直した値を `onChange` で知らせる。

```tsx
// NG：「１２３４５６」や「123 456」で、エラーになる
const validate = (code: string) => (/^\d{6}$/.test(code) ? undefined : "半角の数字で入力してください。");

// OK：OtpInput が半角の数字に直した値を確かめる。足りないのは桁数だけになる
const validate = (code: string) => (code.length === 6 ? undefined : "6桁の確認のコードを入力してください。");
```
