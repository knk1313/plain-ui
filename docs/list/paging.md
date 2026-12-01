# ページ送りと一覧の状態

## 件数が多い一覧

件数が多い一覧は、ページ送りにする。下までスクロールすると続きを読み込む形（無限スクロール）にはしない。

ページ送りにする理由は、次のとおりである。

- 「3ページ目の上のほう」のように、探している項目の位置を覚えて、また戻れる
- 詳細を開いてから戻ったときに、同じページの同じ項目に戻れる
- 一覧の下にある要素（フッターや、一覧の後に続く操作）に、スクロールでたどり着ける
- 読み上げやキーボードで操作する人が、読み込みで増え続ける一覧の中で位置を見失わない

一覧の上に、全体の件数と、今のページで見せている範囲を書く（「1,234件中 51〜100件」）。数値の書き方は [writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」に従う。

1ページの件数は、25件、50件、100件から利用者が選べるようにする。既定は50件にする。選んだ件数は、ほかの状態と同じくURLのクエリに持つ（[一覧の状態とURL](#一覧の状態とurl)）。画面ごとに別の件数や選択肢にしない。

ページ送りは、一覧の下に置く。前のページと次のページへの移動と、ページの番号を並べ、今のページを示す。前後への移動は、見せる文字を「前へ」「次へ」にし、読み上げでは「前のページ」「次のページ」と補う（[components/pagination.md](../components/pagination.md) の「ページ送り」）。今のページは、色に加えて `aria-current="page"` でも示す。ページの移動はURLを変えるため、ボタンではなくリンクにする。全体が1ページに収まるときは、ページ送りを置かない。

```tsx
// ページ送りは Pagination で置く。<nav aria-label="ページ送り">、前後のリンクの読み上げ、aria-current="page" は部品が付ける
const href = (p: number) => (p === 1 ? "/documents" : `/documents?page=${p}`);

<main className="@container">
  <ItemRange total={1234} page={2} pageSize={50} />
  <ul>…</ul>
  <Pagination page={2} pageCount={25} href={href} />
</main>
```

1ページの件数の選択は、ページ送りの隣に置く。全体が1ページに収まるときも、件数が25件を超えるなら置く。件数を変えたときは、1ページ目に戻す。

```tsx
<Field id="per-page" label="表示件数">
  <Select value={perPage} onChange={changePerPage}>
    <option value="25">25件</option>
    <option value="50">50件</option>
    <option value="100">100件</option>
  </Select>
</Field>
```

## 一覧の状態とURL

検索、絞り込み、並べ替え、ページ、1ページの件数の状態は、URLのクエリに持つ。URLを開き直したとき、共有したとき、詳細から戻るボタンで戻ったときに、同じ一覧を開けるようにするためである。選択中のタブをURLで復元する決まり（[components/tabs.md](../components/tabs.md) の「タブの選択をURLから外さない」）と、同じ考え方である。

画面の中の状態だけで持たず、表示するたびにURLから読む。表と縦並びの一覧は、どちらも同じURLの状態から表示する（[layout/mobile.md](../layout/mobile.md) の「画面の幅で並び順や絞り込みを失わない」）。

クエリは、次のように持つ。

| 状態 | クエリの例 | 書き方 |
| --- | --- | --- |
| 検索 | `q=議事録` | 入力した語をそのまま持つ |
| 絞り込み | `folder=my&status=shared` | 絞り込みの項目ごとに、1つのキーを持つ |
| 並べ替え | `sort=updated&order=desc` | 並べ替える列と向きを持つ |
| ページ | `page=2` | 1から数える |
| 1ページの件数 | `per_page=100` | `25`、`50`、`100` のどれか。ほかの値のときは、既定の50件として読む |

```text
/documents?q=議事録&folder=my&sort=updated&order=desc&page=2
```

初めの値（1ページ目、並べ替えの初めの列と向き、絞り込みなし、1ページに50件）は、クエリに書かない。メニューから開いたときと、条件をすべて解除したときに、同じURLになる。

検索、絞り込み、並べ替え、1ページの件数を変えたときは、ページを1ページ目に戻す（`page` をクエリから外す）。前の条件のページ番号が残ると、新しい条件では範囲の外になったり、結果の途中から見せたりする。

## 禁止事項

### 件数が多い一覧を、続けて読み込む形にしない

決まり：`LIST-001`、検査：`review`

件数が多い一覧を、下までスクロールすると続きを読み込む形にしない。詳細から戻ったときに位置を失い、一覧の下の要素にもたどり着けない。ページ送りにする。

```tsx
// NG：下までスクロールすると続きを読み込む
<ul>{items.map((item) => <DocumentItem key={item.id} item={item} />)}</ul>
<div ref={loadMoreRef} />

// OK：ページ送りにし、件数と範囲を書く
<p className="text-sm text-muted-foreground">1,234件中 51〜100件</p>
<ul>{items.map((item) => <DocumentItem key={item.id} item={item} />)}</ul>
<nav aria-label="ページ送り">…</nav>
```

### ページの移動をボタンにしない

決まり：`LIST-002`、検査：`review`

ページ送りの移動を、URLを変えないボタンにしない。開き直したり戻ったりしたときに、同じページを開けない。URLを変えるリンクにする。

```tsx
// NG
<button onClick={() => setPage(page + 1)}>次へ</button>

// OK
<a href="/documents?page=3">次へ</a>
```

### 1ページの件数を、画面ごとに変えない

決まり：`LIST-009`、検査：`review`

1ページの件数の選択肢と既定の値を、画面ごとに変えない。画面を移るたびに、1ページで見える量と、件数の選び方が変わる。選択肢は25件、50件、100件、既定は50件にする。

```tsx
// NG
<option value="20">20件</option>
<option value="200">200件</option>

// OK
<option value="25">25件</option>
<option value="50">50件</option>
<option value="100">100件</option>
```

### 一覧の状態を、画面の中の状態だけで持たない

決まり：`LIST-003`、検査：`review`

検索、絞り込み、並べ替え、ページ、1ページの件数の状態を、画面の中の状態だけで持たない。詳細から戻ったときや開き直したときに、条件が初めに戻る。URLのクエリから読む。

```tsx
// NG
const [sort, setSort] = useState("updated");
const [page, setPage] = useState(1);

// OK：/documents?sort=title&page=2 のように、URLから読む
const sort = searchParams.get("sort") ?? "updated";
const page = Number(searchParams.get("page") ?? "1");
const perPage = ["25", "50", "100"].includes(searchParams.get("per_page") ?? "") ? Number(searchParams.get("per_page")) : 50;
```

### 条件を変えたときに、前のページ番号を残さない

決まり：`LIST-004`、検査：`review`

検索、絞り込み、並べ替え、1ページの件数を変えたときに、前のページ番号を残さない。新しい条件では、範囲の外のページや、結果の途中を開くことになる。1ページ目に戻す。

```tsx
// NG：絞り込みを変えても page=5 が残る
// /documents?status=shared&page=5

// OK：絞り込みを変えたら page を外す
// /documents?status=shared
```
