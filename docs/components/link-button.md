# ボタンの見た目のリンク

「ドキュメントを作成する」のような、ボタンの見た目でページへ移動する操作は、`LinkButton` で置く。`<a>` を出し、`variant` と `size` は `Button` と同じ名前と値にする（上の props の表）。見た目のクラスは `Button` と共有する。`<a>` に `Button` のクラスを写したり、`Button` の `onClick` で移動したりしない（[ボタンとリンクを取り違えない](./prohibitions.md#ボタンとリンクを取り違えない)）。

ルーターのリンク（Next.js の `Link` など）を使うときは、`asChild` を付け、リンクの要素を1つだけ子に渡す。部品は `<a>` を出さず、子の要素に見た目と props を渡す。`href` は子の要素に書く。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | 文字列 | 移動先のURL。`asChild` のときは書かず、子の要素に渡す |
| `variant`、`size` | `Button` と同じ | 省いたときは `secondary` の `md`。`size="icon"` のときは `aria-label` を必ず付ける |
| `asChild` | `true` | 子の要素1つに、見た目と props を渡す。子の要素は `<a>` を出すものにする |

```tsx
<LinkButton href="/documents/new" variant="primary"><PlusIcon aria-hidden="true" className="size-4" />ドキュメントを作成する</LinkButton>
<LinkButton asChild><Link href="/trash">ゴミ箱</Link></LinkButton>
```
