# エラーと読み上げ

エラーを出している間だけ、入力欄に `aria-invalid="true"` を付け、`aria-describedby` からエラーの `id` を指す。読み上げでは、入力欄に移ったときに、エラーがあることと、エラーの文言が伝わる。

エラーを消すときは、エラーの文言と一緒に、`aria-invalid` と、`aria-describedby` の中のエラーの `id` を外す。補足の説明を `aria-describedby` で指しているときは、説明の `id` は残す。

入力欄から離れたときや入力中に、エラーが出た・変わった・消えたときは、フォーカスを動かさずに、`aria-live="polite"` で控えめに読み上げる。入力欄に戻らなくても、離れた入力欄にエラーが出たことと、直せたことが伝わる。`polite` にするのは、入力中の読み上げを遮らないためである。エラーが消えたことは、文言を外すだけでは読み上げられないので、見えない文言（「エラーが直りました。」）を少しの間だけ領域に入れて伝える。

読み上げの領域は、エラーがないときもページに置いておく。領域が文言と一緒に後から入ると、読み上げられないことがある。

送信したときに出たエラーは、各入力欄の領域では読ませない。送信したときは、エラーのまとめ（`role="alert"`）と、最初のエラーの入力欄へ移したフォーカス（`aria-describedby`）で伝わる（[送信したときのエラー](./submit-errors.md#送信したときのエラー)）。各入力欄の領域でも読ませると、同じエラーを2回聞くことになり、エラーが多いと、まとめの読み上げが後ろのエラーに埋もれる。

| 時機 | 各入力欄のエラーの読み上げ | まとめ |
| --- | --- | --- |
| 入力中、入力欄から離れたとき | 出た・変わった・消えたエラーを `polite` で読む | 出さない |
| 送信したとき | 読まない。フォーカスを移した入力欄のエラーだけが `aria-describedby` で伝わる | エラーが2つ以上なら `role="alert"` で読む |

`Field` は、`error` を渡している間、入力欄に `aria-invalid` を付け、`aria-describedby` からエラーを指す。`error` を省くと、どちらも外す。確かめる時機とエラーを消す時機は、`Field` を使う画面の側で、この決まりに沿って決める。

読み上げは `FieldError` が受け持つ。`Field` は `FieldError` をいつも置き、エラーがないときは空の領域だけを出す。`FieldError` は、囲んでいる `form` の送信（`submit`）を受けると、次にフォームのどこかで入力する（`input` か `change`）まで、領域の読み上げを止める（`aria-live="off"`）。送信の後にサーバーから返ったエラーも、この間に出るので読ませない。画面の側で読み上げを切り替える必要はない。送信のボタンを `type="submit"` にし、`form` の `onSubmit` で確かめる。`onClick` で確かめると、送信と分からず、各入力欄の領域でも読み上げる。

```tsx
<Field id="email" label="共有する相手のメールアドレス" error={error}>
  <Input
    type="email"
    value={email}
    onChange={e => {
      setEmail(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す
      if (error) setError(validateEmail(e.target.value));
    }}
    onBlur={() => setError(validateEmail(email))}
  />
</Field>
```

## 禁止事項

### 入力中の値から `aria-invalid` を付けない

決まり：`FORM-003`、検査：`review`

入力中の値が正しい形かどうかから、`aria-invalid` を付けない。エラーを見せていないのに、読み上げでは入力欄が誤りと伝わる。エラーを出している間だけ付ける。

```tsx
// NG：確かめる前から、入力中の値で aria-invalid が付く
<Input type="email" value={email} aria-invalid={!isEmail(email)} />

// OK：エラーを出している間だけ付ける
<Field id="email" label="共有する相手のメールアドレス" error={error}>
  <Input type="email" value={email} />
</Field>
```

### エラーを消した後に、属性を残さない

決まり：`FORM-004`、検査：`review`

エラーの文言を消した後に、`aria-invalid` や、エラーを指す `aria-describedby` を残さない。直した後も、読み上げでは入力欄が誤りと伝わる。文言と一緒に外す。

```tsx
// NG：文言は消えたが、属性が残る
<input id="title" aria-invalid="true" aria-describedby="title-help title-error" />
<p id="title-help">255文字以内で入力してください。</p>

// OK：エラーの属性を外し、説明の id は残す
<input id="title" aria-describedby="title-help" />
<p id="title-help">255文字以内で入力してください。</p>
```
