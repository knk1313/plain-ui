# スクロール

ページ全体のスクロールは、縦方向だけにする。横にはみ出すときは、固定の幅などの原因を直す。表の縦のスクロールも、ページのスクロールに任せる。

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

決まり：`LAYOUT-011`、検査：なし（lint の予定）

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
