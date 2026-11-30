# フォーム

このドキュメントでは、入力を確かめる時機と、エラーを消す時機を決める。

入力欄の描き方（ラベル、必須の示し方、エラーを出す位置、入力欄の種類）は [components.md](./components.md) に、エラーの文言は [writing.md](./writing.md) に書く。送信のボタンを押せるまま残す決まりは、[interaction.md](./interaction.md) の「理由を書かずに押せなくしない」に書く。

## 入力を確かめる時機

入力は、送信したときと、入力欄から離れたとき（`blur`）に確かめる。送信したときは、まだ触れていない入力欄も含めて、すべての入力欄を確かめる。

入力中は、まだエラーの出ていない入力欄を確かめない。入力の途中の値は、書き終えた値と違う形をしていることが多い。たとえば、メールアドレスを1文字目から確かめると、書き終える前に「メールアドレスの形で入力してください。」と出る。入力する人は間違えていないのに、叱られることになる。

入力欄から離れたときは、その入力欄を書き終えたとみなせる。この時機に確かめると、入力する人は、次の入力欄へ進む前に間違いを見つけられる。

| 時機 | エラーの出ていない入力欄 | エラーの出ている入力欄 |
| --- | --- | --- |
| 入力中 | 確かめない | 確かめ直し、直ったらすぐにエラーを消す |
| 入力欄から離れたとき | 確かめる | 確かめ直す |
| 送信したとき | 確かめる | 確かめ直す |

## エラーを消す時機

一度エラーが出た入力欄だけは、入力中にも確かめ直す。直ったら、入力欄から離れるのを待たずに、すぐにエラーを消す。まだ直っていなければ、今の値に合うエラーを出す。

エラーの出ている入力欄では、入力する人はエラーを直そうとしている。入力中に確かめ直すと、直せたことがその場で分かる。離れるまでエラーを残すと、直したのに直っていないように見える。

## エラーと読み上げ

エラーを出している間だけ、入力欄に `aria-invalid="true"` を付け、`aria-describedby` からエラーの `id` を指す。読み上げでは、入力欄に移ったときに、エラーがあることと、エラーの文言が伝わる。

エラーを消すときは、エラーの文言と一緒に、`aria-invalid` と、`aria-describedby` の中のエラーの `id` を外す。補足の説明を `aria-describedby` で指しているときは、説明の `id` は残す。

`Field` は、`error` を渡している間、入力欄に `aria-invalid` を付け、`aria-describedby` からエラーを指す。`error` を省くと、どちらも外す。確かめる時機とエラーを消す時機は、`Field` を使う画面の側で、この決まりに沿って決める。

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

### 入力中に、エラーの出ていない入力欄を確かめない

決まり：`FORM-001`、検査：`review`

入力するたびに、すべての入力欄を確かめない。書き終える前の値でエラーが出て、入力する人は間違えていないのに叱られる。入力欄から離れたときと、送信したときに確かめる。

```tsx
// NG：1文字目からエラーが出る
<Input
  type="email"
  value={email}
  onChange={e => {
    setEmail(e.target.value);
    setError(validateEmail(e.target.value));
  }}
/>

// OK：離れたときに確かめ、エラーが出ている間だけ入力中にも確かめ直す
<Input
  type="email"
  value={email}
  onChange={e => {
    setEmail(e.target.value);
    if (error) setError(validateEmail(e.target.value));
  }}
  onBlur={() => setError(validateEmail(email))}
/>
```

### 直ったエラーを、離れるまで残さない

決まり：`FORM-002`、検査：`review`

エラーの出ている入力欄を、離れたときや送信したときにだけ確かめ直さない。直した後もエラーが残り、直せたかどうかが分からない。入力中にも確かめ直し、直ったらすぐに消す。

```tsx
// NG：直しても、入力欄から離れるまでエラーが消えない
<Input value={title} onChange={e => setTitle(e.target.value)} onBlur={() => setError(validateTitle(title))} />

// OK：エラーが出ている間は、入力中にも確かめ直す
<Input
  value={title}
  onChange={e => {
    setTitle(e.target.value);
    if (error) setError(validateTitle(e.target.value));
  }}
  onBlur={() => setError(validateTitle(title))}
/>
```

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
