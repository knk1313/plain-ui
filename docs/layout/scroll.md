# スクロール

ページ全体のスクロールは、縦方向だけにする。横にはみ出すときは、固定の幅などの原因を直す。表の縦のスクロールも、ページのスクロールに任せる（例外は `DataGrid` だけで、LAYOUT-016 に書く）。

## 禁止事項

### 固定の幅で横にはみ出させない

決まり：`LAYOUT-010`、検査：`review`

`w-[1200px]` のような固定の幅を付けて、狭い画面で横にはみ出させない。伸縮する幅にする。

```tsx
// NG
<div className="w-[1200px]">…</div>

// OK
<div className="w-full max-w-6xl">…</div>
```

### はみ出しを隠して済ませない

決まり：`LAYOUT-011`、検査：`lint:layout`

横にはみ出した要素を、`overflow-x-hidden` で隠して済ませない。はみ出しの原因を直す。

```tsx
// NG
<body className="overflow-x-hidden">…</body>

// OK：はみ出していた固定の幅を直す
<div className="w-full">…</div>
```

### 表の中に縦のスクロールを作らない

決まり：`LAYOUT-016`、検査：`review`

表に高さを決めて、表の中だけを縦にスクロールさせない。縦のスクロールは、ページに任せる。

```tsx
// NG
<div className="max-h-96 overflow-y-auto">
  <table>…</table>
</div>

// OK
<table>…</table>
```

例外は、セルを1つずつ直す表（`DataGrid`）だけとする。使う側が `className` で枠の最大の高さ（`max-h-96` など）を渡したときは、枠の中で縦にもスクロールし、見出しの行を枠の上端に固定する。セルを移りながら値を直す間、どの列の値かを示す見出しの行と、今のセルを、同じ枠の中でいつも見えるようにするためである（[components/data-grid.md](../components/data-grid.md)）。読んで比べる表（`Table`、`DataTable`）には、高さを決めない。
