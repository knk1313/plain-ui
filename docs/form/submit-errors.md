# 送信したときのエラー

送信したときにエラーがあれば、送信を止め、画面の並びで最初のエラーの入力欄へフォーカスを移す。エラーが1つだけのときも移す。フォーカスが送信のボタンに残ると、どこを直せばよいかを、画面を見回して探すことになる。入力欄に移ると、読み上げでもエラーの文言が伝わる（[エラーと読み上げ](./error-announcement.md#エラーと読み上げ)）。

エラーが2つ以上あれば、フォームの先頭に、エラーのまとめを出す。まとめには、件数と、各入力欄へのリンクを書く。最初の入力欄を直しても、ほかに何件あるかが分かり、離れた入力欄へもすぐに移れる。まとめは、`Banner` の `danger` で出す。`danger` のバナーは `role="alert"` を持ち、出たときに読み上げられる。

| エラーの数 | フォーカス | まとめ |
| --- | --- | --- |
| 1つ | そのエラーの入力欄へ移す | 出さない |
| 2つ以上 | 画面の並びで最初のエラーの入力欄へ移す | フォームの先頭に出す |

まとめを、入力欄の下に出すエラーの代わりにしない。各入力欄のすぐ下にも、エラーを出す（[components/field.md](../components/field.md) の「入力のエラーを入力欄から離さない」）。

- リンクの文言は、ラベルとエラーの文言を組にする（「タイトル：タイトルを入力してください。」）
- リンクを押したら、その入力欄へフォーカスを移す。`href` に入力欄の `id` を `#` 付きで渡し、`onClick` で移動を止めて（`preventDefault`）、入力欄の `focus()` を呼ぶ。URLの `#` の後ろで画面を切り替えるアプリでも、画面が変わらないようにするためである
- 入力中にエラーが直ったら、まとめからもその項目を外し、件数を合わせる。すべて直ったら、まとめを消す
- まとめは、送信したときだけ作る。入力欄から離れたときに出たエラーでは、まとめを出さない

ブラウザの入力の検査（`required` や `type="email"` で出る吹き出し）は使わない。`form` に `noValidate` を付ける。付けないと、送信したときにブラウザの吹き出しが先に出て、入力欄の下のエラーも、まとめも出ない。

```tsx
<form noValidate onSubmit={submit} className="space-y-6">
  {errors.length >= 2 && (
    <Banner variant="danger">
      <p>{errors.length}件の入力を直してください。</p>
      <ul className="space-y-1">
        {errors.map(e => (
          <li key={e.id}>
            <a
              href={`#${e.id}`}
              className="underline"
              onClick={event => {
                event.preventDefault();
                document.getElementById(e.id)?.focus();
              }}
            >
              {e.label}：{e.message}
            </a>
          </li>
        ))}
      </ul>
    </Banner>
  )}
  …
</form>

// submit の中で、確かめた後に、画面の並びで最初のエラーの入力欄へフォーカスを移す
if (errors.length > 0) {
  document.getElementById(errors[0].id)?.focus();
  return;
}
```

サーバーで見つかった入力のエラー（「このメールアドレスは登録されていません。」など）も、入力欄に結び付けられるものは、送信したときのエラーと同じに扱う。入力欄に結び付けられない失敗は、[送信中と送信後](./submitting.md#送信中と送信後)の失敗として扱う。

## 禁止事項

### 送信した後に、フォーカスを送信のボタンに残さない

決まり：`FORM-005`、検査：`review`

送信したときにエラーがあるのに、フォーカスを送信のボタンに残さない。どこを直せばよいかを画面から探すことになり、読み上げではエラーがあることも伝わらない。画面の並びで最初のエラーの入力欄へフォーカスを移す。

```tsx
// NG：エラーを出すだけで、フォーカスはボタンに残る
if (errors.length > 0) {
  setErrors(errors);
  return;
}

// OK：最初のエラーの入力欄へフォーカスを移す
if (errors.length > 0) {
  setErrors(errors);
  document.getElementById(errors[0].id)?.focus();
  return;
}
```

### エラーのまとめを、件数だけにしない

決まり：`FORM-006`、検査：`review`

エラーが2つ以上あるときのまとめを、「入力にエラーがあります。」のような件数や問題だけにしない。どの入力欄を直せばよいかが分からず、離れた入力欄へ移る手段もない。件数と、各入力欄へのリンクを書く。

```tsx
// NG
<Banner variant="danger">入力にエラーがあります。</Banner>

// OK
<Banner variant="danger">
  <p>2件の入力を直してください。</p>
  <ul>
    <li><a href="#title" className="underline" onClick={focusField}>タイトル：タイトルを入力してください。</a></li>
    <li><a href="#share-email" className="underline" onClick={focusField}>共有する相手のメールアドレス：メールアドレスの形で入力してください。</a></li>
  </ul>
</Banner>
```
