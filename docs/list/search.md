# 検索、絞り込み、並べ替え

## 検索

検索の入力欄は、一覧の上の左端に置く。一覧の中身を探す入力欄なので、ヘッダーではなく、探す対象の一覧のすぐ上に置く。入力欄は `type="search"` にし、何を探すかが分かるラベルを付ける（「ドキュメントを検索」）。

検索する時機は、次の2つの形から選ぶ。どちらも検索の入力欄の部品（[#57](https://github.com/knk1313/plain-ui/issues/57)）で選べる。

| 形 | 動き | 合う場面 |
| --- | --- | --- |
| 入力のたびに少し待って絞る（既定） | 入力が約0.3秒止まったら、検索する | ふだんの一覧。結果がすぐ返り、打ちながら絞り込みたい |
| Enterで確定する | Enterキーを押したときに検索する | 1回の検索に時間がかかる。打っている途中の語で検索すると、結果が何度も入れ替わって読みにくい |

迷ったときは、既定の形にする。入力のたびに待たずに検索すると、1文字ごとに結果が入れ替わり、取得も無駄に増える。

検索で変わるURLは、履歴に足さず、今のURLを置き換える（`history.replaceState`、ルーターの `replace`）。履歴に足すと、戻るボタンが1文字ずつ前の語に戻り、一覧の前の画面に戻れない。

結果が0件のときは、一覧の場所に空の状態を出し、条件を外す操作を置く（[writing/error-and-empty.md](../writing/error-and-empty.md) の「エラーと空の状態」）。検索の入力欄と絞り込みは、0件のときも消さない。語を直して探し直せるようにするためである。0件のときは、ページ送りを置かない。

```tsx
<EmptyState message="条件に一致するドキュメントがありません。" actionLabel="絞り込みを解除する" onAction={clearConditions} />
```

## 絞り込み

絞り込みの項目が3つまでなら、一覧の上の検索の入力欄の隣に並べる。4つ以上なら、「絞り込み」のボタンから開くポップオーバー（[#58](https://github.com/knk1313/plain-ui/issues/58)）に、すべての項目をまとめる。768px未満で横に並びきらないときも、ポップオーバーにまとめる。

かけている絞り込みは、一覧の上にチップで示す。チップには、項目と値を書き（「状態：共有中」）、そこから1つずつ外せるようにする。2つ以上かけているときは、チップの後に「すべて解除」を置く。ポップオーバーにまとめたときも、閉じた後に何で絞っているかが一覧の上で分かるようにするためである。

チップは `TagGroup` で並べる（[components/tag-group.md](../components/tag-group.md) の「タググループ」）。チップ1つの見た目は `Chip` の決まり（[components/chip.md](../components/chip.md) の「チップ」）に従う。外すボタンには、何を外すかが分かる名前（`removeLabel`）を付ける。押せる範囲は、[layout/hit-area.md](../layout/hit-area.md) の「押せる範囲」に従い、部品が44×44pxに広げる。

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

表では、並べ替えのできる列の見出しをボタンにし、向きを矢印のアイコンと `aria-sort` で示す（[components/table.md](../components/table.md) の「表」）。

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

## 禁止事項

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
