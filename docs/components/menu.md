# メニュー

メニューは `Menu` で置き、項目を `MenuItem` で2つ以上並べる。開くボタンは `Menu` が `Button` で作る。破壊的な項目は、`MenuSeparator` の後ろの末尾に、`variant="danger"` で置く。

| props | 値 | 決まり |
| --- | --- | --- |
| `label`（`Menu`） | 文字列 | 開くボタンの名前。`icon` を渡したときは、ボタンの `aria-label` になる |
| `icon`（`Menu`） | アイコン | 渡すと、アイコンだけのボタン（`ghost`、`size="icon"`）で開く。行の操作のメニューに使う。省いたときは、`label` の文字の `secondary` のボタンで開く |
| `variant`（`Menu`） | `secondary`、`ghost` | 開くボタンの見た目。省いたときは `secondary`。タブの並びの末尾の「その他のタブ」のように、並びに溶け込ませる開くボタンだけを `ghost` にする。`icon` を渡したときは、いつも `ghost` になる |
| `variant`（`MenuItem`） | `ghost`、`danger` | 省いたときは `ghost`。`danger` は `danger-text` の文字で描き、末尾に置く |
| `disabled`（`MenuItem`） | `true` | 押せなくする。`disabled` の属性ではなく `aria-disabled` にし、矢印キーでは止まるが、押しても実行せず、メニューも閉じない。項目の名前だけを薄くする |
| `description`（`MenuItem`） | 文字列 | 項目の名前の下に出す補足。押せない項目には、押せない理由と権限の得方を書く。`aria-describedby` で項目に結ぶ |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。`Menu` では開くボタンに付く |

`MenuItem` は `button` の標準の属性（`onClick` など）を、そのまま受け取る。項目を選ぶと、メニューを閉じて開いたボタンへフォーカスを戻してから、`onClick` を実行する。項目が1つ以下のメニューを開くと、開発時に `console.warn` で1回だけ知らせる。

```tsx
<Menu label="その他の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
  <MenuItem onClick={rename}>タイトルを変更する</MenuItem>
  <MenuItem onClick={duplicate}>複製する</MenuItem>
  <MenuSeparator />
  <MenuItem variant="danger" onClick={confirmDelete}>ゴミ箱に移動する</MenuItem>
</Menu>
```

権限がなくて押せない項目は、権限を得られる見込みがあるなら、隠さずに `disabled` にし、`description` に押せない理由と権限の得方を書く（[interaction/permissions.md](../interaction/permissions.md) の「権限」）。押せない項目にも矢印キーで止まり、読み上げでは、押せないことと理由が伝わる（WAI-ARIAのメニューの書き方と同じ）。

```tsx
<MenuItem disabled description="編集者だけが移動できます。管理者に編集の権限を依頼してください。">
  フォルダに移動する
</MenuItem>
```

`MenuSeparator` は、`Separator` を `decorative={false}` で描く。メニューの中の区切りは、項目のまとまりの区切りとして読み上げにも伝える。

## メニューの作り方

Popover API（`popover` 属性）で開閉し、キーボードの操作を自作する。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層への表示、メニューの外を押したときに閉じること（light dismiss）、ほかのメニューを開いたときに前のメニューを閉じること |
| 自作する | `role="menu"`、`role="menuitem"` と、開くボタンの `aria-haspopup="menu"`、`aria-expanded`。開いたら最初の項目にフォーカスを移すこと。上下の矢印キーで項目を移動し（端では反対の端へ回る）、Home、Endで最初と最後へ移ること。Escキーで閉じること。Tabキー（Shift+Tabキー）でメニューの外へ出たときに閉じること。項目を選んだときと、Escキーで閉じたときに、開いたボタンへフォーカスを戻すこと |
| 作らない | サブメニュー（項目の中のメニュー）、項目の頭文字のキーで項目へ移る操作（type-ahead） |

Tabキーでメニューの外へ出たときは、メニューを閉じ、フォーカスはTabキーのふつうの移動先へ進める。開いたボタンへは戻さない。APGのMenu and Menubar Patternが、Tabキーでメニューの外へフォーカスを移し、メニューを閉じるとしているためである。Tabキーはメニューの項目の間を移らない。項目の間は矢印キーで移る。

頭文字のキーで項目へ移る操作は作らない。APGでは省いてよい操作であり、操作が2つ以上で多すぎないメニューなら、矢印キーとHome、Endで足りる。

サブメニューを作らないのは、[ナビゲーション](../navigation.md)と同じく、操作を深い階層に隠さないためである。操作が多いときは、メニューを分けるか、画面に直接置く。

メニューは、CSSのanchor positioningで、開いたボタンの真下に、ボタンの左端に合わせて置く（`position-area: block-end span-inline-end`）。下に入りきらないときは、ボタンの上に出す（`position-try-fallbacks: flip-block`）。anchor positioningに対応していないブラウザでは、開いたときに、ボタンの位置からメニューの位置を計算して真下に置く。どちらの場合も、重なり順の `z-50` は付けない。

## 禁止事項

### 操作が1つだけのメニューを作らない

決まり：`COMPONENTS-014`、検査：`review`

操作が1つしかないのに、メニューの中に入れない。直接押せるボタンにする。

```tsx
// NG
<Menu label="ドキュメントの操作">
  <MenuItem>ドキュメントを共有する</MenuItem>
</Menu>

// OK
<Button>ドキュメントを共有する</Button>
```

### 破壊的な操作をメニューの途中に置かない

決まり：`COMPONENTS-015`、検査：`review`

削除のような破壊的な操作を、ほかの項目の間に置かない。区切り線のあと、末尾に置く。

```tsx
// NG
<Menu label="ドキュメントの操作">
  <MenuItem>タイトルを変更する</MenuItem>
  <MenuItem>ゴミ箱に移動する</MenuItem>
  <MenuItem>複製する</MenuItem>
</Menu>

// OK
<Menu label="ドキュメントの操作">
  <MenuItem>タイトルを変更する</MenuItem>
  <MenuItem>複製する</MenuItem>
  <MenuSeparator />
  <MenuItem variant="danger">ゴミ箱に移動する</MenuItem>
</Menu>
```

### メニューにサブメニューを作らない

決まり：`COMPONENTS-023`、検査：`review`

メニューの項目の中に、さらにメニューを作らない。操作が深い階層に隠れ、キーボードでもたどりにくい。メニューを分けるか、画面に直接置く。

```tsx
// NG
<Menu label="ドキュメントの操作">
  <MenuItem>タイトルを変更する</MenuItem>
  <SubMenu label="移動する">
    <MenuItem>フォルダに移動する</MenuItem>
  </SubMenu>
</Menu>

// OK
<Menu label="ドキュメントの操作">
  <MenuItem>タイトルを変更する</MenuItem>
  <MenuItem>フォルダに移動する</MenuItem>
</Menu>
```
