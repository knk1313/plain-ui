# タググループ

外せるチップを並べるときは、`TagGroup` で置く。一覧の上の「かけている絞り込み」（[list/search.md](../list/search.md#絞り込み) の「絞り込み」）や、ドキュメントに付けたタグに使う。`TagGroup` が `Chip` を `<ul>` に並べ、矢印キーでの移動、Delete キーと Backspace キーでの削除、外した後のフォーカスの移し先を受け持つ。チップ1つの見た目と外すボタンの決まりは、[チップ](./chip.md#チップ)に従う。

並べるタグは使う側で持ち、`items` に渡す。外す操作をすると、`TagGroup` がそのタグの `key` で `onRemove` を呼ぶ。`items` から消すのは使う側である。使う側が `items` から消すまで、フォーカスは動かさない。保存を確かめてから消すときも、消えた時点でフォーカスを移す。

キーボードでは、並び全体でTabキーの止まる位置を1つにする。最初は先頭のタグの外すボタンに止まり、その後は最後にフォーカスを受けたタグに止まる。

| キー | 振る舞い |
| --- | --- |
| 右矢印、左矢印 | 次と前のタグの外すボタンへ移る。端では回らず、止まる |
| Home、End | 最初と最後のタグの外すボタンへ移る |
| Delete、Backspace | フォーカスのあるタグを外す |
| Enter、Space | フォーカスのあるタグを外す（ネイティブの `button` の振る舞い） |

外した後のフォーカスは、次の順で移す（[a11y.md](../a11y.md) の A11Y-006）。外すボタンをマウスで押したときも同じにする。

1. 外したタグと同じ位置のタグ（次のタグ）
2. 末尾のタグを外したときは、前のタグ
3. すべて外したときは、`onEmpty` を呼ぶ。使う側が、「絞り込み」のボタンのような、操作を続けられる場所へフォーカスを移す

`items` が0件のときは、何も描かない。0件の並びを置くと、読み上げで「0項目のリスト」と読まれるだけになる。

| props | 値 | 決まり |
| --- | --- | --- |
| `items` | `{ key: string; label: string }` の配列 | 並べるタグ。並べた順に出す。`key` は並びの中で重ならない値にする。`label` は「状態：共有中」のように、項目と値を書く |
| `onRemove` | `(key: string) => void` | 外す操作をしたときに、そのタグの `key` で呼ぶ。省くと、外すボタンを出さず、キーボードの操作も持たない |
| `removeLabel` | `(item) => string` | 外すボタンの名前を、タグごとに作る。何を外すかを含める（`` item => `「${item.label}」の絞り込みを外す` ``）。`onRemove` を渡すときは必ず渡す（型で求める） |
| `onEmpty` | `() => void` | 外す操作で最後のタグが消えた後に呼ぶ。フォーカスを移す。`onRemove` を渡すときは必ず渡す（型で求める） |
| `aria-label`、`aria-labelledby` | 文字列 | タグの並びの名前（「かけている絞り込み」）。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないときは、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
const [filters, setFilters] = useState(activeFilters);

<Button id="filter-button">絞り込み</Button>
{filters.length > 0 && (
  <div className="flex flex-wrap items-center gap-2">
    <TagGroup
      aria-label="かけている絞り込み"
      items={filters}
      onRemove={key => setFilters(current => current.filter(filter => filter.key !== key))}
      removeLabel={item => `「${item.label}」の絞り込みを外す`}
      onEmpty={() => document.getElementById("filter-button")?.focus()}
    />
    {filters.length >= 2 && <Button variant="muted" size="sm" onClick={clearFilters}>すべて解除</Button>}
  </div>
)}
```

「すべて解除」のような、チップではないボタンは、`TagGroup` の外（すぐ後ろ）に置く。並びの中に置くと、矢印キーで移る先にチップ以外が混ざる。

[トークン入力](./token-input.md)（`TokenInput`）は、入力欄の前に `TagGroup` を置いて作る。入力欄が空のときの Backspace キーで直前のタグを外すのは、トークン入力の側で `onRemove` と同じ処理を呼ぶ。`onEmpty` で入力欄へフォーカスを戻す。末尾のタグで右矢印キーを押したとき、`TagGroup` はイベントを止めないので、トークン入力の側で受け取って入力欄へ戻せる。

## タググループの作り方

WAI-ARIAの `grid` や `listbox` にはせず、ネイティブの `<ul>` と `<li>`、`Chip` の外すボタン（`<button>`）に、roving tabindex と矢印キーの移動を足して作る。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 並びとタグの数の読み上げ（`<ul>`、`<li>`）。外すボタンを Enter キーと Space キーで押すこと、ボタンの名前の読み上げ（`<button>` と `aria-label`） |
| 自作する | 左右の矢印キーで隣のタグへ、Home、Endで最初と最後のタグへ移ること。roving tabindexで、Tabキーで止まる外すボタンを1つにすること（`Chip` の `removeTabIndex`）。Delete キーと Backspace キーで外すこと。外したタグが `items` から消えた後に、隣のタグか `onEmpty` へフォーカスを移すこと |
| 作らない | 上下の矢印キーでの移動（折り返した行のどのタグへ移るかが、幅で変わるため）、端から反対の端へ回ること、タグを選ぶ（選択の状態を持つ）こと、並べ替え |

`grid` にしない理由は、チップの中で操作できるのが外すボタンの1つだけだからである。APGのLayout Grid（宛先のピルの一覧）は、名前のリンクと外すボタンの2つのセルを1行にしているため `grid` を使う。チップの文字は押せないので、`grid` にしても1行に止まるセルが1つになり、`row` と `gridcell` を付ける手間と、読み上げの操作の切り替えだけが増える。

`listbox` にしない理由は、`listbox` が選択肢から選ぶための役割で、`option` の中にボタンを置けないからである。タグは選ぶものではなく、外すものである。

端で回らないのは、トークン入力で、末尾のタグから右矢印キーで入力欄へ戻れるようにするためである。回ると、入力欄へ戻る前に先頭のタグへ飛ぶ。

外したタグを消すのは使う側なので、`TagGroup` は外したタグの `key` と位置を覚えておき、そのタグが `items` から消えたときにフォーカスを移す。マウスで押したときも移すのは、押したボタンが消えると、フォーカスが画面の先頭に戻るためである。

## 禁止事項

### 外せるチップの並びを、画面ごとに組まない

決まり：`COMPONENTS-035`、検査：`review`

外せるチップを2つ以上並べるときに、`<ul>` と `Chip` で画面ごとに組まない。外すボタンがすべてTabキーの止まる位置になり、外した後のフォーカスも画面ごとに作ることになる。`TagGroup` を使う。

```tsx
// NG：外すボタンの数だけTabキーで止まり、外すとフォーカスが消える
<ul aria-label="かけている絞り込み">
  {filters.map(filter => (
    <li key={filter.key}>
      <Chip onRemove={() => removeFilter(filter.key)} removeLabel={`「${filter.label}」の絞り込みを外す`}>{filter.label}</Chip>
    </li>
  ))}
</ul>

// OK
<TagGroup
  aria-label="かけている絞り込み"
  items={filters}
  onRemove={removeFilter}
  removeLabel={item => `「${item.label}」の絞り込みを外す`}
  onEmpty={focusFilterButton}
/>
```

例外は、`DataTable` の中のかけている絞り込みだけとする。`DataTable` は、部品の中で `<ul>` に `Chip` を並べ、絞り込みが2つ以上なら同じ並びの末尾に「すべて解除」のボタンを置く。チップを外すとURLが変わるので、外した後のフォーカスは、「選択を解除する」のような、押すと消えるほかの要素と同じ仕組みで、新しいクエリで描き直されてから部品が移す（次のチップ、なければ前のチップ、それもなければ一覧の上の最初の操作）。タグだけを並べる `TagGroup` には「すべて解除」を入れられず、外した後のフォーカスも `TagGroup` と `DataTable` の両方が移すことになるため、`TagGroup` に替えていない。外すボタンは、チップの数だけTabキーで止まる。部品の外で、画面ごとに組むことは認めない（[data-table.md](./data-table.md)）。

### 取り消せない削除を、チップを外す操作にしない

決まり：`COMPONENTS-036`、検査：`review`

ドキュメントやメンバーの削除のような、取り消せない操作を、`TagGroup` のチップを外す操作にしない。Delete キーと Backspace キーを1回押すだけで、確認なしに実行される（[interaction/before.md](../interaction/before.md) の INTERACTION-002）。チップを外すのは、絞り込みの条件や、保存する前のタグのような、すぐに付け直せるものだけにする。

```tsx
// NG：Delete キーを押すと、確認なしにメンバーを外す
<TagGroup aria-label="メンバー" items={members} onRemove={removeMemberFromProject} removeLabel={item => `「${item.label}」を外す`} onEmpty={focusAddButton} />

// OK：メンバーは表に並べ、外す操作は確認のダイアログを経る
<Button variant="danger" onClick={() => setConfirmTarget(member)}>プロジェクトから外す</Button>
```
