# ページ送り

`Pagination` は、`<nav aria-label="ページ送り">` の中に、「前へ」、ページの番号、「次へ」をリンクで並べる。今のページは、`accent` の面と文字の太さに加えて、`aria-current="page"` で示す。全体が1ページのときは、何も描かない。

ページが多いときは、最初、最後、今の前後1ページを出し、間を「…」にする（1 … 4 5 6 … 20）。間が1ページだけのときは、「…」にせずそのページを出す。置き場所の幅が768px未満では、ページの番号を隠し、「前へ」「5 / 20」「次へ」だけにする。「5 / 20」は、読み上げでは「20ページ中 5ページ目」と伝える。「前へ」「次へ」は、読み上げでは「前のページ」「次のページ」と伝える。最初のページの「前へ」と、最後のページの「次へ」は、位置を変えずに押せない見た目（`aria-disabled`）で残す。

狭い形への切り替えは、画面の幅ではなく、置き場所の幅で決める（[layout/responsive.md](../layout/responsive.md) の「幅とレスポンシブ」）。表と一覧の切り替えと同じく、本文の領域に `@container` を付け、部品の側は `@3xl:`（768px）の条件で番号を出す。`@container` の付いた入れ物の中に置かないと、画面が広くても狭い形のままになる。

| props | 値 | 決まり |
| --- | --- | --- |
| `page` | 数値 | 今のページ。1から数える |
| `pageCount` | 数値 | 全体のページ数。1以下なら何も描かない |
| `href` | `(page: number) => string` | ページの番号から、そのページのURLを作る。クエリの名前や、1ページ目で `page` を外すこと（[list/paging.md](../list/paging.md#一覧の状態とurl) の「一覧の状態とURL」）は、使う側で決める |
| `renderLink` | `(props) => ReactNode` | ルーターのリンクで描くときに渡す。受け取った `href`、`className`、`aria-current`、`children` を、そのままリンクに渡す。省いたときは `a` で描く |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const page = Number(searchParams.get("page") ?? "1");
const href = (p: number) => (p === 1 ? "/documents" : `/documents?page=${p}`);

<main className="@container">
  <ItemRange total={1234} page={page} pageSize={50} />
  <ul>…</ul>
  <Pagination page={page} pageCount={25} href={href} className="mt-6" />
</main>

// ルーターのリンクで描く
<Pagination page={page} pageCount={25} href={href} renderLink={props => <Link {...props} />} />
```
