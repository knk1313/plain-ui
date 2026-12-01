# 一覧の操作

このドキュメントでは、一覧の検索、絞り込み、並べ替え、ページ送り、複数選択とまとめての操作の作り方と、一覧の状態をURLに持つ決まりを書く。どの画面に検索、絞り込み、並べ替えを置くかは、[scenario.md](./scenario.md) から決める。ここには、置くと決めたときの作り方を書く。

これらを組み合わせた表は、データテーブル（[components/data-table.md](./components/data-table.md)）で置ける。表の見た目は [components/table.md](./components/table.md) の「表」に、表と縦並びの一覧の切り替えは [layout/mobile.md](./layout/mobile.md) の「モバイルのレイアウト」に書く。

## 一覧の上の並び

一覧の上には、上から順に次のものを置く。置かないと決めたものは省く。

1. 検索の入力欄と、絞り込み
2. かけている絞り込みのチップ
3. 全体の件数と今のページの範囲、768px未満では並び順の選択

行を選んでいる間は、1と2の場所を、まとめての操作のバーに替える（[複数選択とまとめての操作](#複数選択とまとめての操作)）。

## 検索

検索の入力欄は、一覧の上の左端に置く。一覧の中身を探す入力欄なので、ヘッダーではなく、探す対象の一覧のすぐ上に置く。入力欄は `type="search"` にし、何を探すかが分かるラベルを付ける（「ドキュメントを検索」）。

検索する時機は、次の2つの形から選ぶ。どちらも検索の入力欄の部品（[#57](https://github.com/knk1313/plain-ui/issues/57)）で選べる。

| 形 | 動き | 合う場面 |
| --- | --- | --- |
| 入力のたびに少し待って絞る（既定） | 入力が約0.3秒止まったら、検索する | ふだんの一覧。結果がすぐ返り、打ちながら絞り込みたい |
| Enterで確定する | Enterキーを押したときに検索する | 1回の検索に時間がかかる。打っている途中の語で検索すると、結果が何度も入れ替わって読みにくい |

迷ったときは、既定の形にする。入力のたびに待たずに検索すると、1文字ごとに結果が入れ替わり、取得も無駄に増える。

検索で変わるURLは、履歴に足さず、今のURLを置き換える（`history.replaceState`、ルーターの `replace`）。履歴に足すと、戻るボタンが1文字ずつ前の語に戻り、一覧の前の画面に戻れない。

結果が0件のときは、一覧の場所に空の状態を出し、条件を外す操作を置く（[writing.md](./writing.md) の「エラーと空の状態」）。検索の入力欄と絞り込みは、0件のときも消さない。語を直して探し直せるようにするためである。0件のときは、ページ送りを置かない。

```tsx
<EmptyState message="条件に一致するドキュメントがありません。" actionLabel="絞り込みを解除する" onAction={clearConditions} />
```

## 絞り込み

絞り込みの項目が3つまでなら、一覧の上の検索の入力欄の隣に並べる。4つ以上なら、「絞り込み」のボタンから開くポップオーバー（[#58](https://github.com/knk1313/plain-ui/issues/58)）に、すべての項目をまとめる。768px未満で横に並びきらないときも、ポップオーバーにまとめる。

かけている絞り込みは、一覧の上にチップで示す。チップには、項目と値を書き（「状態：共有中」）、そこから1つずつ外せるようにする。2つ以上かけているときは、チップの後に「すべて解除」を置く。ポップオーバーにまとめたときも、閉じた後に何で絞っているかが一覧の上で分かるようにするためである。

チップは `TagGroup` で並べる（[components/tag-group.md](./components/tag-group.md) の「タググループ」）。チップ1つの見た目は `Chip` の決まり（[components/chip.md](./components/chip.md) の「チップ」）に従う。外すボタンには、何を外すかが分かる名前（`removeLabel`）を付ける。押せる範囲は、[layout/hit-area.md](./layout/hit-area.md) の「押せる範囲」に従い、部品が44×44pxに広げる。

```tsx
<div className="flex flex-wrap items-center gap-2">
  <TagGroup
    aria-label="かけている絞り込み"
    items={filters}
    onRemove={removeFilter}
    removeLabel={item => `「${item.label}」の絞り込みを外す`}
    onEmpty={focusFilterButton}
  />
  <Button variant="muted" size="sm" onClick={clearFilters}>すべて解除</Button>
</div>
```

## 並べ替え

表では、並べ替えのできる列の見出しをボタンにし、向きを矢印のアイコンと `aria-sort` で示す（[components/table.md](./components/table.md) の「表」）。

768px未満の縦並びの一覧には見出しがないため、一覧の上の件数の横に、並び順の選択（`Select`）を置く。選択肢には、列と向きを合わせて書く（「更新日が新しい順」「タイトル順」）。表の見出しと、同じURLの状態（`sort` と `order`）を読み書きする。

```tsx
<Field id="sort" label="並び順">
  <Select value={`${sort}-${order}`} onChange={changeSort}>
    <option value="updated-desc">更新日が新しい順</option>
    <option value="updated-asc">更新日が古い順</option>
    <option value="title-asc">タイトル順</option>
  </Select>
</Field>
```

## 件数が多い一覧

件数が多い一覧は、ページ送りにする。下までスクロールすると続きを読み込む形（無限スクロール）にはしない。

ページ送りにする理由は、次のとおりである。

- 「3ページ目の上のほう」のように、探している項目の位置を覚えて、また戻れる
- 詳細を開いてから戻ったときに、同じページの同じ項目に戻れる
- 一覧の下にある要素（フッターや、一覧の後に続く操作）に、スクロールでたどり着ける
- 読み上げやキーボードで操作する人が、読み込みで増え続ける一覧の中で位置を見失わない

一覧の上に、全体の件数と、今のページで見せている範囲を書く（「1,234件中 51〜100件」）。数値の書き方は [writing.md](./writing.md) の「日付、数値、単位」に従う。

1ページの件数は、25件、50件、100件から利用者が選べるようにする。既定は50件にする。選んだ件数は、ほかの状態と同じくURLのクエリに持つ（[一覧の状態とURL](#一覧の状態とurl)）。画面ごとに別の件数や選択肢にしない。

ページ送りは、一覧の下に置く。前のページと次のページへの移動と、ページの番号を並べ、今のページを示す。前後への移動は、見せる文字を「前へ」「次へ」にし、読み上げでは「前のページ」「次のページ」と補う（[components/pagination.md](./components/pagination.md) の「ページ送り」）。今のページは、色に加えて `aria-current="page"` でも示す。ページの移動はURLを変えるため、ボタンではなくリンクにする。全体が1ページに収まるときは、ページ送りを置かない。

```tsx
<p className="text-sm text-muted-foreground">1,234件中 51〜100件</p>
<ul>…</ul>
<nav aria-label="ページ送り">
  <a href="/documents">
    <span aria-hidden="true">前へ</span>
    <span className="sr-only">前のページ</span>
  </a>
  <a href="/documents">1</a>
  <a href="/documents?page=2" aria-current="page">2</a>
  <a href="/documents?page=3">3</a>
  <a href="/documents?page=3">
    <span aria-hidden="true">次へ</span>
    <span className="sr-only">次のページ</span>
  </a>
</nav>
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

## 複数選択とまとめての操作

ゴミ箱のように、同じ操作を何件にもくり返す画面には、複数選択とまとめての操作を置く。置くかどうかは、[scenario.md](./scenario.md) の「同じ操作をくり返す場面」から決める。

選ぶためのチェックボックスは、各行の先頭に置く。表では先頭の列に、縦並びの一覧では各項目の左端に置く。各行のチェックボックスには、何を選ぶかが分かる `aria-label` を付ける（「「週次の定例の議事録」を選ぶ」）。表の見出しの行の先頭には、今のページをすべて選ぶチェックボックスを置く。一部だけを選んでいるときは、`indeterminate` にする。

1件でも選ぶと、一覧の上の検索と絞り込みの場所を、まとめての操作のバーに替える。バーには、左に選んだ件数（「3件を選択中」）を、続けてまとめての操作のボタンと「選択を解除する」を置く。件数の文は、選ぶたびに読み上げられるように `role="status"` の中に書く。`role="status"` の要素は、何も選んでいないときも画面に置いたまま（中を空にして）にし、中の文だけを替える。出したばかりの要素に初めから入っている文は、読み上げられないことがあるためである。すべての選択を外すと、検索と絞り込みに戻す。

```tsx
<div className="flex items-center gap-2">
  <p role="status">3件を選択中</p>
  <Button onClick={restoreSelected}>元に戻す</Button>
  <Button variant="danger" onClick={() => setConfirmOpen(true)}>完全に削除する</Button>
  <Button variant="muted" size="sm" onClick={clearSelection}>選択を解除する</Button>
</div>
```

見出しのチェックボックスで選ぶのは、今のページの行だけにする。条件に一致するすべての項目を選ぶには、ページをすべて選んだ後に、バーに「すべての1,234件を選ぶ」を出し、それを押したときだけ選ぶ。押した後は、バーの件数を「1,234件を選択中」に変える。ここでの全件は、今の検索と絞り込みに一致する項目であり、データのすべてではない。

選択は、URLに持たない。ページを移ったとき、検索、絞り込み、並べ替え、1ページの件数を変えたときは、選択を外す。見えていない項目を選んだまま、まとめての操作をしないようにするためである。

まとめての破壊的な操作では、確認のダイアログ（`ConfirmDialog`）のタイトルに件数を書く（[scenario.md](./scenario.md) の「同じ操作をくり返す場面」）。数値の書き方は、[writing.md](./writing.md) の「日付、数値、単位」に従う。

```tsx
<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  title="3件のドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  confirmVariant="danger"
  onConfirm={() => deletePermanently(selectedIds)}
/>
```

## 一覧の状態とURL

検索、絞り込み、並べ替え、ページ、1ページの件数の状態は、URLのクエリに持つ。URLを開き直したとき、共有したとき、詳細から戻るボタンで戻ったときに、同じ一覧を開けるようにするためである。選択中のタブをURLで復元する決まり（[components/tabs.md](./components/tabs.md) の「タブの選択をURLから外さない」）と、同じ考え方である。

画面の中の状態だけで持たず、表示するたびにURLから読む。表と縦並びの一覧は、どちらも同じURLの状態から表示する（[layout/mobile.md](./layout/mobile.md) の「画面の幅で並び順や絞り込みを失わない」）。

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

### 検索の入力のたびに、履歴を足さない

決まり：`LIST-005`、検査：`review`

検索の語が変わるたびに、URLを履歴に足さない。戻るボタンが1文字ずつ前の語に戻り、一覧の前の画面に戻れない。今のURLを置き換える。

```tsx
// NG：1文字ごとに履歴が増える
router.push(`/documents?q=${encodeURIComponent(q)}`);

// OK
router.replace(`/documents?q=${encodeURIComponent(q)}`);
```

### かけている絞り込みを、ポップオーバーの中にだけ示さない

決まり：`LIST-006`、検査：`review`

かけている絞り込みを、ポップオーバーを開かないと分からない形にしない。一覧が少ない理由が分からず、外すためにも開き直すことになる。一覧の上にチップで示し、そこから外せるようにする。

```tsx
// NG：何で絞っているかは、開かないと分からない
<Button>絞り込み</Button>
<ul>…</ul>

// OK
<Button>絞り込み</Button>
<TagGroup
  aria-label="かけている絞り込み"
  items={filters}
  onRemove={removeFilter}
  removeLabel={item => `「${item.label}」の絞り込みを外す`}
  onEmpty={focusFilterButton}
/>
<ul>…</ul>
```

### 見出しのチェックボックスで、見えていない項目まで選ばない

決まり：`LIST-007`、検査：`review`

表の見出しのチェックボックスで、ほかのページの項目まで選ばない。利用者は見えている行だけを選んだつもりで、見ていない項目までまとめて操作してしまう。見出しのチェックボックスは今のページだけを選び、全件はバーの「すべてのn件を選ぶ」を押したときだけ選ぶ。

```tsx
// NG：今のページの50件のつもりで、1,234件を選ぶ
<Checkbox aria-label="このページのすべてを選ぶ" onChange={() => selectAllMatching()} />

// OK：今のページだけを選び、全件は別の操作にする
<Checkbox aria-label="このページのすべてを選ぶ" onChange={() => selectPage(items)} />
<Button variant="muted" size="sm" onClick={selectAllMatching}>すべての1,234件を選ぶ</Button>
```

### まとめての破壊的な操作の確認に、件数を書かずにすませない

決まり：`LIST-008`、検査：`review`

まとめての破壊的な操作の確認のダイアログで、何件が対象かを省かない。全件を選んでいたことに気づかないまま実行してしまう。タイトルに件数を書く。

```tsx
// NG
<ConfirmDialog title="選んだドキュメントを完全に削除しますか？" … />

// OK
<ConfirmDialog title="1,234件のドキュメントを完全に削除しますか？" … />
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

### ページや条件を変えた後に、選択を残さない

決まり：`LIST-010`、検査：`review`

ページを移ったときや、検索、絞り込み、並べ替え、1ページの件数を変えたときに、前の選択を残さない。見えていない項目を選んだまま、まとめての操作をしてしまう。選択はURLに持たず、ページと条件が変わったら外す。

```tsx
// NG：ページを移っても、前のページで選んだ行を残す
const [selected, setSelected] = useState<string[]>([]);

// OK：選んだときの条件と今の条件が違えば、選んでいないとして読む
const current = selection.key === queryKey ? selection.ids : [];
```
