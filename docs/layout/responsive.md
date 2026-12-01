# 幅とレスポンシブ

ブレークポイントは、画面の構成を切り替えるときだけに使う。使うのは `md`（768px）と `lg`（1024px）の2つにする。幅の小さな違いは、折り返しや伸縮で吸収する。ページの外周の余白も `md` で切り替える（[spacing/placement.md](../spacing/placement.md#ページの外周) の「ページの外周」）。

表と一覧の切り替えのように、部品の形を置き場所の幅に合わせて変えるときは、画面の幅ではなく、置き場所の幅で切り替える（コンテナクエリ）。本文の領域に `@container` を付け、部品の側で `@2xl:` のような幅の条件を使う。サイドバーの有無やダイアログの中かどうかで、使える幅が変わるためである。

読み物や案内のページは、最大幅を `max-w-3xl`（768px）にして中央に寄せる。本文の1行の長さは、ページの幅とは別に [typography.md](../typography.md) で決める。

一覧や表は、情報の量に応じて、使える幅をすべて使う。

## 禁止事項

### 小さな違いのためにブレークポイントを使わない

決まり：`LAYOUT-005`、検査：`review`

文字の大きさや余白の小さな調整のために、`sm:` などのブレークポイントを使わない。ブレークポイントは、構成を切り替えるときだけに使う。

```tsx
// NG
<p className="text-sm sm:text-base">ゴミ箱のドキュメントは、移動してから30日後に完全に削除されます。</p>

// OK：768px以上で2列にする
<div className="grid gap-4 md:grid-cols-2">…</div>
```

### 読み物を画面いっぱいに広げない

決まり：`LAYOUT-006`、検査：`review`

読み物や案内のページを、画面の幅いっぱいに広げない。最大幅を決めて、中央に寄せる。

```tsx
// NG
<article>…</article>

// OK
<article className="mx-auto max-w-3xl">…</article>
```

### 一覧や表を狭い最大幅に閉じ込めない

決まり：`LAYOUT-007`、検査：`review`

一覧や表を、読み物と同じ最大幅に閉じ込めない。使える幅をすべて使う。

```tsx
// NG
<div className="mx-auto max-w-3xl">
  <table>…</table>
</div>

// OK
<div className="w-full">
  <table>…</table>
</div>
```

### 表と一覧を、画面の幅で切り替えない

決まり：`LAYOUT-013`、検査：`review`

表と一覧を、`md:` のような画面の幅の条件で切り替えない。サイドバーがあると、画面の幅が768px以上でも表を置く場所は狭く、表がはみ出す。置き場所の幅（コンテナクエリ）で切り替える。

```tsx
// NG：画面の幅で切り替える
<DocumentList rows={rows} className="md:hidden" />
<DocumentTable rows={rows} className="hidden md:table" />

// OK：置き場所の幅で切り替える
<DocumentList rows={rows} className="@2xl:hidden" />
<DocumentTable rows={rows} className="hidden @2xl:table" />
```
