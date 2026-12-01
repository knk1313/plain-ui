# フォームのまとまり

項目が多いフォームを、見出しで区切って1画面に置くときは、まとまりごとに `FormSection` で包む（[form/long-forms.md](../form/long-forms.md) の「見出しで区切る」）。既にある内容の編集や、設定の画面のように、項目を行き来して見直すフォームに使う。初めて作るときに一度だけ通る流れには、[手順の表示](./form-steps.md)（`FormSteps`）を使う。

`FormSection` が持つのは、見出しと、中の項目の並びの見た目だけである。入力の値、確かめ方、エラーのまとめ、送信は、まとまりの外のフォームが1つのフォームとして持つ。送信のボタンは、フォームの末尾に1つ置き、まとまりごとには置かない（FORM-015）。

- 見出しは、`level` に合わせて `h2` か `h3` で描く。大きさは [typography.md](../typography.md) のサイズの表の、セクション見出し（h2）と小見出し（h3）に合わせる
- 見出しと項目の間、項目どうしの間は、M（`space-y-4`）で離す。まとまりどうしは、親の `space-y-8` で離す（[spacing/placement.md](../spacing/placement.md#セクションどうしの間) の「セクションどうしの間」）。区切り線は引かない
- まとまりは `<section>` で描き、名前（`aria-labelledby`）は付けない。名前を付けるとランドマーク（region）になり、まとまりの数だけランドマークが増えて、移動の一覧が埋まる。読み上げでは、見出しの一覧からまとまりへ移れる

| props | 値 | 決まり |
| --- | --- | --- |
| `title` | 文字列 | まとまりの見出し。「基本の情報」「共有の設定」のように、中の項目をまとめる名前を書く |
| `level` | `2`、`3` | 見出しの階層。省いたときは `2`。ページの `h1` の下に置くなら `2`、ダイアログ（タイトルが `h2`）の中や、`h2` の節の中に置くなら `3` にする |
| `children` | 部品 | `Field` のような入力欄を並べる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<form noValidate onSubmit={submit} className="space-y-8">
  <FormSection title="基本の情報">
    <Field id="title" label="タイトル" required><Input /></Field>
    <Field id="summary" label="概要"><Textarea /></Field>
  </FormSection>
  <FormSection title="共有の設定">
    <Field id="email" label="共有する相手のメールアドレス"><Input type="email" /></Field>
  </FormSection>
  <Button type="submit" variant="primary">変更を保存する</Button>
</form>
```

## 禁止事項

### まとまりの見出しの階層を、見た目の大きさで選ばない

決まり：`COMPONENTS-047`、検査：`review`

`FormSection` の `level` を、見出しを大きく見せたい、小さく見せたいという理由で選ばない。`level` は見出しの階層と大きさの両方を決めるので、大きさで選ぶと、読み上げの見出しの一覧で、まとまりがページの構造からずれる（[a11y.md](../a11y.md) の A11Y-001）。置く場所の見出しに続けて選ぶ。

```tsx
// NG：ダイアログのタイトル（h2）の中なのに、大きく見せたいので 2 にする
<Dialog title="ドキュメントの設定" …>
  <FormSection title="基本の情報" level={2}>…</FormSection>
</Dialog>

// OK
<Dialog title="ドキュメントの設定" …>
  <FormSection title="基本の情報" level={3}>…</FormSection>
</Dialog>
```
