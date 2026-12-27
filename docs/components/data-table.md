# データテーブル

`DataTable` は、読んで比べる・行ごとに操作する一覧のブロックである。[表](./table.md)（`Table`）に、検索（`SearchField`）、絞り込み（`Select` と `Chip`）、並べ替え（`SortableHeader`）、複数選択とまとめての操作（`Checkbox`）、件数と範囲（`ItemRange`）、ページ送り（`Pagination`）を組み合わせ、[list.md](../list.md) の決まりどおりに並べる。読み込み中、0件、取得の失敗の状態も、部品が出し分ける。

セルを選んでその場で編集する表（表計算のような表）には使わない。それはデータグリッド（`DataGrid`）で作る（COMPONENTS-053）。

## 状態とURL

検索、絞り込み、並べ替え、ページ、1ページの件数は、URLのクエリだけに持つ（[list/paging.md](../list/paging.md#一覧の状態とurl) の「一覧の状態とURL」）。部品はURLにもルーターにも触らない。使う側が、今のクエリを `searchParams` で渡し、部品が知らせる新しいクエリ（`onNavigate`）でURLを変える。どのルーターでも、ルーターなしでも同じ形で使えるようにするためである。

- 検索を変えたときは、`onNavigate` の `replace` が `true` になる。履歴に足さず、今のURLを置き換える（LIST-005）
- 絞り込み、並べ替え、1ページの件数を変えたときは、`replace` が `false` になる。どれも1ページ目に戻す（LIST-004）
- ページの移動は、`Pagination` のリンクで行う（LIST-002）。リンクの先は `href` で作り、ルーターのリンクで描くときは `renderLink` を渡す
- 初めの値（1ページ目、`defaultSort`、絞り込みなし、50件）は、クエリに書かない。データテーブルの持たないキー（`tab` など）は、そのまま残す

データの取得、検索、並べ替え、ページ分けは、使う側が行う。部品と同じ読み方でクエリを読む `readDataTableQuery` を使い、今のページの行を `rows` に、条件に一致する全体の件数を `total` に渡す。並べ替えられない列や、選択肢にない絞り込み、25・50・100以外の件数のような知らない値は、初めの値として読む。

| クエリ | 状態 |
| --- | --- |
| `q` | 検索の語 |
| 絞り込みの `key`（`status`） | 選んだ選択肢の `value` |
| `sort`、`order` | 並べ替える列の `key` と、`asc` か `desc` |
| `page` | 今のページ。1から数える |
| `per_page` | `25`、`50`、`100` のどれか |

選択はURLに持たない。ページ、検索、絞り込み、並べ替え、1ページの件数が変わったら、部品が選択を外す（LIST-010）。

## 並び

上から順に、次のものを置く（[list/toolbar.md](../list/toolbar.md#一覧の上の並び) の「一覧の上の並び」）。

1. 検索欄と絞り込み。絞り込みが3つまでなら、検索欄の隣に選択を並べ、4つ以上なら「絞り込み」のポップオーバーにまとめる。3つまでのときも、置き場所の幅が768px未満ではポップオーバーにまとめる
2. かけている絞り込みのチップ。2つ以上かけているときは「すべて解除」を続ける
3. 全体の件数と今のページの範囲。縦並びの一覧のときは、隣に並び順の選択を置く
4. 表か、縦並びの一覧
5. ページ送りと、1ページの件数の選択。件数の選択は、全体が25件を超えるときだけ置く

1件でも行を選ぶと、1と2の場所を、まとめての操作のバー（選んだ件数、`bulkActions`、「すべてのn件を選ぶ」、「選択を解除する」）に替える。

表と縦並びの一覧は、置き場所の幅で切り替える（[layout/mobile.md](../layout/mobile.md)）。部品の外側に `@container` を付け、672px（`@2xl`）から表にする。行ごとの操作（`rowActions`）を持つときは、768px（`@3xl`）から表にする。縦並びの一覧には、先頭の列をタイトルとして出し、続けて `list` を付けた列だけを出す。行ごとの操作は、項目の下に並べる。

## 状態ごとの出し分け

| 状態 | 出すもの |
| --- | --- |
| 読み込み中（`status="loading"`） | 表と一覧の形のまま `Skeleton` を並べ、`aria-busy` を付ける。件数とページ送りは出さない |
| 取得の失敗（`status="error"`） | `ErrorState`。表と一覧は出さない（COMPONENTS-011） |
| 0件で、検索も絞り込みもかけていない | `empty` で渡した空の状態 |
| 0件で、検索か絞り込みをかけている | 「条件に一致する<`itemName`>がありません。」と「絞り込みを解除する」。検索欄と絞り込みは消さず、ページ送りは置かない |

## props

| props | 値 | 決まり |
| --- | --- | --- |
| `itemName` | 文字列 | 項目の名前（「ドキュメント」）。表の名前（「ドキュメントの一覧」）、検索欄の名前（「ドキュメントを検索」）、0件の文言に使う |
| `columns` | `DataTableColumn[]` | 列。下の表 |
| `filters` | `DataTableFilter[]` | 絞り込みの項目。`key`（クエリのキー）、`label`（「状態」）、`options`（`value` と `label`）。`q`、`sort`、`order`、`page`、`per_page` はキーに使えない |
| `defaultSort` | `{ key, order }` | 並べ替えの初めの列と向き |
| `searchable` | `true`、`false` | 検索欄を置く。省いたときは `true` |
| `searchParams` | `URLSearchParams` | 今のURLのクエリ |
| `onNavigate` | `(next, { replace }) => void` | 新しいクエリでURLを変える。`replace` が `true` なら履歴に足さない |
| `href` | `(next: URLSearchParams) => string` | ページ送りのリンクの先。省いたときは `?<クエリ>` |
| `renderLink` | `(props) => ReactNode` | ページ送りをルーターのリンクで描く（`Pagination` の `renderLink`） |
| `rows` | 配列 | 今のページの行 |
| `total` | 数値 | 条件に一致する全体の件数 |
| `rowKey` | `(row) => string` | 行を見分けるキー |
| `status` | `ready`、`loading`、`error` | 取得の状態。省いたときは `ready` |
| `onRetry` | `() => void` | 取得に失敗したときの「もう一度読み込む」 |
| `empty` | `{ message, actionLabel, onAction }` | データがまだないときの空の状態（`EmptyState`） |
| `bulkActions` | `(selection) => ReactNode` | まとめての操作のボタン。渡すと、各行の先頭と見出しにチェックボックスを置く。`selection` は、選んだ行の `ids`、全件を選んだかの `all`、件数の `count`、選択を外す `clear` を持つ |
| `rowLabel` | `(row) => string` | 行のチェックボックスの名前（「「週次の定例の議事録」を選ぶ」）に使うタイトル。`bulkActions` を渡すときは必ず渡す |
| `rowActions` | `(row) => ReactNode` | 行ごとの操作のボタン |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

`DataTableColumn` は、次の値を持つ。

| 値 | 決まり |
| --- | --- |
| `key` | 列を見分けるキー。並べ替えのできる列では、クエリの `sort` の値になる |
| `header` | 列の見出し |
| `cell` | `(row) => ReactNode`。セルの中身 |
| `sort` | `{ asc, desc }`。渡した列だけ並べ替えられる。768px未満の並び順の選択に出す文言（「更新日が古い順」「更新日が新しい順」）を書く |
| `className` | 揃え、折り返し、隠す列の条件だけに使う（`min-w-48`、`whitespace-nowrap text-center`、`hidden @4xl:table-cell`）。見出しとセルの両方に付く |
| `list` | 縦並びの一覧にも出す。先頭の列はいつも出すので、2列目からのうち、状態と判断に要る列にだけ付ける（LAYOUT-025） |

## 例

```tsx
const config = { columns, filters, defaultSort: { key: "updated", order: "desc" } } as const;

function DocumentsPage() {
  // ルーターの searchParams を渡す。ルーターがなければ new URLSearchParams(location.search)
  const [searchParams, setSearchParams] = useSearchParams();
  const query = readDataTableQuery(searchParams, config);
  const { data, error, isLoading, refetch } = useDocuments(query);

  return (
    <main className="@container">
      <DataTable
        itemName="ドキュメント"
        {...config}
        searchParams={searchParams}
        onNavigate={(next, { replace }) => setSearchParams(next, { replace })}
        renderLink={props => <Link {...props} />}
        rows={data?.rows ?? []}
        total={data?.total ?? 0}
        rowKey={d => d.id}
        status={error ? "error" : isLoading ? "loading" : "ready"}
        onRetry={refetch}
        empty={{ message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: create }}
        rowLabel={d => d.title}
        bulkActions={selection => (
          <Button variant="danger" onClick={() => confirmDelete(selection)}>ゴミ箱に移動する</Button>
        )}
      />
    </main>
  );
}
```

まとめての操作で `selection.all` が `true` のときは、`ids` ではなく、今の検索と絞り込みに一致するすべての項目が対象である。`readDataTableQuery` で読んだ条件で操作する。破壊的な操作では、確認のダイアログのタイトルに `selection.count` の件数を書く（LIST-008）。操作を終えたら `selection.clear()` を呼ぶ。

## データテーブルの作り方

今ある部品を組み合わせて作り、依存パッケージは増やさない。表の見た目と並べ替えの見出しは `Table` と `SortableHeader` を、検索欄は `SearchField` を、件数とページ送りは `ItemRange` と `Pagination` を、そのまま使う。状態は部品の中に持たず、表示するたびに `searchParams` から読む。部品の中に持つのは、URLに持たない選択だけである。

押した要素が消えるときは、フォーカスを移す。チップを外したら次のチップ（なければ前のチップ、それもなければ一覧の上の最初の操作）へ、「選択を解除する」と「すべて解除」を押したら一覧の上の最初の操作へ、「すべての◯件を選ぶ」を押したら隣の「選択を解除する」へ移す。まとめての操作の後に `selection.clear()` を呼んだときも、押したボタンと一緒にフォーカスが消えていれば、一覧の上の最初の操作へ移す。URLが変わる操作では、新しいクエリで描き直されるのを待ってから移す。

選んだ件数の文は `role="status"` の要素に書き、何も選んでいないときも要素を置いたまま、中を空にする（[list/toolbar.md](../list/toolbar.md#複数選択とまとめての操作) の「複数選択とまとめての操作」）。

かけている絞り込みは、`Chip` を `ul` に並べ、2つ以上なら末尾に「すべて解除」を置いて示す。外せるチップの並びを `TagGroup` で置く決まり（COMPONENTS-035）の例外であり、理由は [tag-group.md](./tag-group.md#外せるチップの並びを画面ごとに組まない) に書く。

## 禁止事項

### セルを編集する表にデータテーブルを使わない

決まり：`COMPONENTS-053`、検査：`review`

セルを選んでその場で書き換える表を、`DataTable` の `cell` に入力欄を並べて作らない。行ごとのチェックボックスやボタンと、セルの中の入力欄でTabキーの止まる所が増え、矢印キーでセルを移る操作もない。表計算のように編集する表は、データグリッド（`DataGrid`、`role="grid"`）で作る。

```tsx
// NG：セルに入力欄を並べて、その場で編集させる
const columns = [{ key: "price", header: "単価", cell: row => <Input value={row.price} onChange={…} /> }];
<DataTable columns={columns} … />

// OK：DataTable は読んで比べる表にし、編集は行の操作から開く
const columns = [{ key: "price", header: "単価", cell: row => formatNumber(row.price), className: "text-right" }];
<DataTable columns={columns} rowActions={row => <Button size="sm" onClick={() => edit(row)}>編集する</Button>} … />
```

### データテーブルの `searchParams` を、画面の中の状態で作らない

決まり：`COMPONENTS-054`、検査：`review`

`DataTable` に渡す `searchParams` を、画面の中の `useState` で作り、`onNavigate` でその状態だけを書き換えない。条件がURLに残らず、詳細から戻ったときや開き直したときに、一覧が初めに戻る（LIST-003）。今のURLのクエリを渡し、`onNavigate` でURLを変える。

```tsx
// NG
const [params, setParams] = useState(new URLSearchParams());
<DataTable searchParams={params} onNavigate={next => setParams(next)} … />

// OK
const [searchParams, setSearchParams] = useSearchParams();
<DataTable searchParams={searchParams} onNavigate={(next, { replace }) => setSearchParams(next, { replace })} … />
```
