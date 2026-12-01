# エラーのまとめ

送信したときにエラーが2つ以上あれば、フォームの先頭に、エラーのまとめを `ErrorSummary` で出す。まとめには、件数と、各入力欄へのリンクを書く。いつ作り、どれを外すかは、[送信したときのエラー](../form/submit-errors.md)に従う。

`ErrorSummary` は、`Banner` の `danger` で描く。`role="alert"` を持つので、出たときに読み上げられる。リンクの文言は、ラベルとエラーの文言を組にする（「タイトル：タイトルを入力してください。」）。リンクを押すと、URLを変えずに、その入力欄へフォーカスを移す。

`ErrorSummary` が持つのは、見た目とリンクの振る舞いだけである。どの入力欄を渡すかは、使う側が決める。

- 送信したときにエラーが2つ以上あれば、エラーの入力欄を覚えておき、まとめを作る。1つのときは作らない
- 入力欄から離れたときに出たエラーは、まとめに足さない
- 入力中に直った入力欄は外して渡す。すべて直ると `items` が空になり、何も描かない
- 送信したときのフォーカスは、まとめではなく、画面の並びで最初のエラーの入力欄へ移す（`FORM-005`）。部品は、フォーカスを動かさない

まとめを、入力欄の下に出すエラーの代わりにしない。各入力欄のすぐ下にも、`Field` でエラーを出す（`COMPONENTS-005`）。

| props | 値 | 決まり |
| --- | --- | --- |
| `items` | `{ id, label, message }` の配列 | まとめに出すエラー。画面の並びの順に渡す。`id` は入力欄の `id` で、リンクの `href` と、押したときにフォーカスを移す先になる。`label` は入力欄のラベル、`message` は入力欄の下に出しているのと同じエラーの文言。空のときは何も描かない |
| `noun` | `入力`、`回答` | 件数の文（「2件の入力を直してください。」）で、何を直すか。質問への答えは `回答` にする。省いたときは `入力` |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
// 送信したときにエラーだった入力欄の id。2つ以上のときだけ作る
const [summary, setSummary] = useState<string[]>([]);
const items = fields
  .filter(field => summary.includes(field.id) && errors[field.id])
  .map(field => ({ id: field.id, label: field.label, message: errors[field.id] }));

<form noValidate onSubmit={submit} className="space-y-6">
  <ErrorSummary items={items} />
  <div className="space-y-4">
    <Field id="title" label="タイトル" required error={errors.title}>…</Field>
    <Field id="body" label="本文" required error={errors.body}>…</Field>
  </div>
  <Button type="submit" variant="primary">作成する</Button>
</form>
```

## エラーのまとめの作り方

リンクは `<a>` にし、`href` に入力欄の `id` を `#` 付きで書く。押したときは、`onClick` で移動を止め（`preventDefault`）、`document.getElementById` で探した入力欄の `focus()` を呼ぶ。URLの `#` の後ろで画面を切り替えるアプリでも、押しただけで画面が変わらないようにするためである。

件数は `formatNumber` で書く（[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」）。

| 分け方 | 内容 |
| --- | --- |
| 部品が持つ | `Banner` の `danger` での表示（`role="alert"`）、件数の文、ラベルとエラーの文言を組にしたリンク、押したときのフォーカスの移動、空のときに描かないこと |
| 使う側が持つ | 入力の確かめ、いつまとめを作るか（送信したときに2つ以上）、直った入力欄を外すこと、送信したときに最初のエラーの入力欄へフォーカスを移すこと |
| 作らない | まとめへのフォーカスの移動、入力欄から離れたときのまとめ |
