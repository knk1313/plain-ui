# ツリービュー

フォルダや、分類の入れ子のような、階層のある項目を開閉し、1つを選ぶときに使う。`TreeView` に、項目の並び（`items`）を渡す。子のある項目は、名前の左の印で開閉する。複数の選択と、ドラッグでの並べ替えや移動は作らない。

項目は、行を押すか、Enter キーか Space キーで選ぶ。開閉の印を押すと、選ばずに開閉だけをする。選んだ項目は、面（`accent`）と文字の太さで示す。縦に並ぶので、太さを変えても隣の項目はずれない。

選択は、`value` と `onChange` で使う側が持つか、`defaultValue` で部品の中に持つ。開閉は部品の中に持ち、初めに開いておく項目を `defaultExpanded` で渡す。

キーボードでは、WAI-ARIA の Tree View パターンのとおり、次のキーで動かす。Tab キーで止まるのは、ツリーの中の1つの項目だけ（選択中の項目、なければ最初の項目）にする。

| キー | 動き |
| --- | --- |
| ↓、↑ | 見えている次の項目、前の項目へ移る |
| → | 閉じた項目を開く。開いた項目では、最初の子へ移る。子のない項目では何もしない |
| ← | 開いた項目を閉じる。それ以外では、親の項目へ移る |
| Home、End | 見えている最初の項目、最後の項目へ移る |
| Enter、Space | 項目を選ぶ |

| props | 値 | 決まり |
| --- | --- | --- |
| `items` | `TreeViewItem[]` | 項目の並び。項目は `id`、`label`、`icon`（任意）、`children`（任意）を持つ。`children` が1つ以上ある項目を、開閉できる項目にする |
| `value` | 文字列、`null` | 選択中の項目の `id`。渡すと、選択を使う側で持つ |
| `defaultValue` | 文字列、`null` | `value` を省いたときの初めの選択 |
| `onChange` | `(id: string) => void` | 項目を選んだときに呼ぶ。選択中の項目をもう一度選んだときは呼ばない |
| `defaultExpanded` | 文字列の配列 | 初めに開いておく項目の `id` |
| `aria-label`、`aria-labelledby` | 文字列 | ツリーの名前（「フォルダ」）。どちらもないときは、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<TreeView
  aria-label="フォルダ"
  items={[
    {
      id: "projects",
      label: "プロジェクト",
      icon: <FolderIcon aria-hidden="true" className="size-4" />,
      children: [{ id: "brief", label: "企画書.pdf", icon: <FileTextIcon aria-hidden="true" className="size-4" /> }],
    },
  ]}
  defaultExpanded={["projects"]}
  value={folderId}
  onChange={setFolderId}
/>
```

## ツリービューの作り方

`<ul role="tree">` の中に `<li role="treeitem">` を並べ、子は `<ul role="group">` で入れ子にする。項目には `aria-level`、`aria-setsize`、`aria-posinset`、`aria-selected` を付け、子のある項目にだけ `aria-expanded` を付ける。閉じた項目の子は描かない。

フォーカスは、ロービングの `tabindex`（1つの項目だけ `tabIndex={0}`、ほかは `-1`）で `treeitem` そのものに置く。フォーカスの輪は、入れ子の子まで囲まないように、項目の行にだけ描く。項目の中には、ボタンやリンクのような押せる要素を置かない。`treeitem` の中の押せる要素は、読み上げで項目と区別できず、Tab キーでも止まらないためである。開閉の印は、押せる要素にせず、項目のクリックの中で押された位置を見て開閉する。キーボードでは左右の矢印キーで開閉する。

開閉の印の押せる範囲は44×44pxにし、子のない項目にも同じ幅の空きを置いて、名前の先頭をそろえる。階層ごとに24pxずつ字下げする。

## 禁止事項

### 入れ子のない一覧に `TreeView` を使わない

決まり：`COMPONENTS-115`、検査：`review`

階層のない項目の並びを、`TreeView` で見せない。読み上げで「ツリー」と読まれ、矢印キーの操作も一覧とは違うので、利用者が迷う。1つを選ぶなら選択肢の数で部品を選び（[部品の使い分け](./choosing.md)）、ページへ移るならリンクの一覧にする。

```tsx
// NG
<TreeView aria-label="フォルダ" items={[{ id: "a", label: "請求書" }, { id: "b", label: "契約書" }]} />

// OK
<RadioGroup legend="フォルダ" name="folder">
  <Radio value="a">請求書</Radio>
  <Radio value="b">契約書</Radio>
</RadioGroup>
```
