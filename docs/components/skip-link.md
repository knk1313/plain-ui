# 本文へ移動のリンク

共通のナビゲーションを飛ばすリンク（[a11y.md](../a11y.md#本文へ移動のリンクを省かない) の A11Y-002）は、`SkipLink` で置く。ふだんは見えず、フォーカスしたときだけ画面の左上に出る。文言は「本文へ移動」に固定する。

置く場所と移動先は、使う側の共通レイアウトで決める。ページの先頭（`Header` より前）に置き、`href` に本文の領域（`main`）の `id` を `#` 付きで渡す。`Header` には含めない。

| props | 値 | 決まり |
| --- | --- | --- |
| `href` | `#` で始まる文字列 | 移動先の `main` の `id`。`main` に同じ `id` を付ける |

```tsx
<SkipLink href="#main" />
<Header brand="Plain Docs" nav={<Nav />} />
<main id="main" tabIndex={-1} className="outline-none">…</main>
```

`main` には `tabIndex={-1}` を付け、移った後にフォーカスを受けられるようにする。URLの `#` の後ろで画面を切り替えるアプリでは、`#main` に移ると画面が変わる。`onClick` で移動を止め（`preventDefault`）、`main` にフォーカスを移す。
