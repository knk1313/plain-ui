# ボタングループ

ボタングループは `ButtonGroup` で置き、中に `Button` を2つ以上並べる。補助的な操作が多いときは、末尾に `Menu` を `label="その他"` の文字のボタンで置き、残りの操作をまとめる。`ButtonGroup` は `role="group"` の `div` で描き、名前（`aria-label` か `aria-labelledby`）でまとまりを読み上げに伝える。

| props | 値 | 決まり |
| --- | --- | --- |
| `aria-label`、`aria-labelledby` | 文字列 | まとまりの名前。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないと、開発時に `console.warn` で1回だけ知らせる |
| `orientation` | `horizontal`、`vertical` | 省いたときは `horizontal`。`vertical` は縦に並べ、ボタンの幅を一番広いボタンにそろえる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。中のボタンの角の丸みや線は、`ButtonGroup` が決める |

くっつけたときの角の丸みと境目の線は、`ButtonGroup` が中のボタンに当てる（[余白](../spacing.md)の「くっつけて並べる部品」）。外側の角だけを `rounded-md` で丸め、境目には `border` の色の線を1本だけ引く。フォーカスの輪は、隣のボタンに隠れないように、ボタンの内側に描く。

中のボタンは、次のようにそろえる。

- `variant` は省いて `secondary` にする。`ghost` は面がなく、まとまりに見えない。`primary` は、まとまりの中の1つだけを強く見せてしまう
- `size` は、すべて同じ値にする。縦に並べるときは `sm` を使わない。`sm` は見た目の外に押せる範囲を上下に広げるため、縦に並べると隣のボタンの押せる範囲と重なる
- 末尾の `Menu` には `icon` を渡さない。`icon` を渡すと `ghost` のボタンになり、ほかのボタンと面がそろわない

中のボタンは、どれもTabキーで止まる。矢印キーで移る形（`role="toolbar"`）にはしない。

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
```
