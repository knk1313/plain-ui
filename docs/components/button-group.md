# ボタングループ

ボタングループは `ButtonGroup` で置き、中に `Button` を2つ以上並べる。ページを移動する操作は、`LinkButton` で並べてよい。アイコンだけのボタンは、`Tooltip` で包んで名前を見せてよい。補助的な操作が多いときは、末尾に `Menu` を `label="その他"` の文字のボタンで置き、残りの操作をまとめる。`ButtonGroup` は `role="group"` の `div` で描き、名前（`aria-label` か `aria-labelledby`）でまとまりを読み上げに伝える。

| props | 値 | 決まり |
| --- | --- | --- |
| `aria-label`、`aria-labelledby` | 文字列 | まとまりの名前。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないと、開発時に `console.warn` で1回だけ知らせる |
| `orientation` | `horizontal`、`vertical` | 省いたときは `horizontal`。`vertical` は縦に並べ、ボタンの幅を一番広いボタンにそろえる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。中のボタンの角の丸みや線は、`ButtonGroup` が決める |

くっつけたときの角の丸みと境目の線は、`ButtonGroup` が直下のボタン（`Button` の `button` と `LinkButton` の `a`）に当てる（[余白](../spacing/placement.md#くっつけて並べる部品)の「くっつけて並べる部品」）。`Menu` はボタンの隣にメニューの `div` を、`Tooltip` はボタンの隣にツールチップの `span` を置くので、`ButtonGroup` は直下の子の順ではなく、ボタンとリンクだけを数える。先頭のボタンは直下の最初の子とし、後ろにボタンかリンクが続くボタンの後ろの角を丸めない。`Tooltip` で包んだボタンと `LinkButton` は、`ButtonGroup` の直下に置く。`div` や `span` で包むと、くっつけた見た目が当たらない。外側の角だけを `rounded-md` で丸め、境目には `border` の色の線を1本だけ引く。フォーカスの輪は、隣のボタンに隠れないように、ボタンの内側に描く。

中のボタンは、次のようにそろえる。

- `variant` は省いて `secondary` にする。`ghost` は面がなく、まとまりに見えない。`primary` は、まとまりの中の1つだけを強く見せてしまう
- `size` は、すべて同じ値にする。縦に並べるときは `sm` を使わない。`sm` は見た目の外に押せる範囲を上下に広げるため、縦に並べると隣のボタンの押せる範囲と重なる
- 末尾の `Menu` には `icon` と `variant="ghost"` を渡さない。`ghost` のボタンになり、ほかのボタンと面がそろわない
- `LinkButton` も、`variant` と `size` を、ほかのボタンと同じ決まりでそろえる

中のボタンとリンクは、どれもTabキーで止まる。矢印キーで移る形（`role="toolbar"`）にはしない。リンクを混ぜても、`role="group"` のままにする。

```tsx
<ButtonGroup aria-label="ドキュメントの操作">
  <Button onClick={share}>共有する</Button>
  <Button onClick={duplicate}>複製する</Button>
  <Menu label="その他">
    <MenuItem onClick={rename}>タイトルを変更する</MenuItem>
    <MenuItem onClick={move}>フォルダに移動する</MenuItem>
    <MenuSeparator />
    <MenuItem variant="danger" onClick={confirmDelete}>ゴミ箱に移動する</MenuItem>
  </Menu>
</ButtonGroup>

<ButtonGroup aria-label="表示の倍率">
  <Button size="icon" aria-label="縮小する"><ZoomOutIcon aria-hidden="true" className="size-4" /></Button>
  <Button size="icon" aria-label="拡大する"><ZoomInIcon aria-hidden="true" className="size-4" /></Button>
</ButtonGroup>

<ButtonGroup aria-label="ページの移動">
  <Tooltip content="前のドキュメント">
    <Button size="icon" aria-label="前のドキュメント"><ChevronLeftIcon aria-hidden="true" className="size-4" /></Button>
  </Tooltip>
  <LinkButton href="/documents">一覧に戻る</LinkButton>
  <Tooltip content="次のドキュメント">
    <Button size="icon" aria-label="次のドキュメント"><ChevronRightIcon aria-hidden="true" className="size-4" /></Button>
  </Tooltip>
</ButtonGroup>
```

## 禁止事項

### ボタングループの中のボタンを、要素で包まない

決まり：`COMPONENTS-102`、検査：`review`

`ButtonGroup` の中のボタンとリンクを、`div` や `span` で包まない。`ButtonGroup` は直下のボタンとリンクにだけ角の丸みと境目の線を当てるので、包んだボタンは角が丸いまま、線のないまま並ぶ。`Tooltip` で包むのはよい。`Tooltip` はボタンを包む要素を足さず、ボタンをそのまま直下に置き、ツールチップの `span` をボタンの隣に置く。

```tsx
// NG：span で包むと、くっつけた見た目が当たらない
<ButtonGroup aria-label="表示の倍率">
  <span><Button size="icon" aria-label="縮小する"><ZoomOutIcon aria-hidden="true" className="size-4" /></Button></span>
  <span><Button size="icon" aria-label="拡大する"><ZoomInIcon aria-hidden="true" className="size-4" /></Button></span>
</ButtonGroup>

// OK
<ButtonGroup aria-label="表示の倍率">
  <Tooltip content="縮小する">
    <Button size="icon" aria-label="縮小する"><ZoomOutIcon aria-hidden="true" className="size-4" /></Button>
  </Tooltip>
  <Tooltip content="拡大する">
    <Button size="icon" aria-label="拡大する"><ZoomInIcon aria-hidden="true" className="size-4" /></Button>
  </Tooltip>
</ButtonGroup>
```
