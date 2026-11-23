# レイアウト

このドキュメントでは、画面の骨格、幅、重なりと影、スクロール、押せる範囲を決める。

画面の骨格は、アプリの共通レイアウトで決める。ページの地色、外側の余白、最大幅、ナビゲーションの配置を共通にする。外側の余白は、[spacing.md](./spacing.md) の「ページの外周」に従う。

## 幅とレスポンシブ

ブレークポイントは、画面の構成を切り替えるときだけに使う。使うのは `md`（768px）と `lg`（1024px）の2つにする。幅の小さな違いは、折り返しや伸縮で吸収する。ただし、ページの外周の余白（`p-4 md:p-6`）は、`md` で切り替える。

読み物や案内のページは、最大幅を `max-w-3xl`（768px）にして中央に寄せる。本文の1行の長さは、ページの幅とは別に [typography.md](./typography.md) で決める。

一覧や表は、情報の量に応じて、使える幅をすべて使う。

## 地色、重なり、影

ページの地色は、共通レイアウトで `bg-background` を指定する。カードを使う画面では、地色の `bg-background` とカードの `bg-card` で区別する。

固定のナビゲーション、モーダル、メニュー、通知の重なり順は、次のように共通で決める。モーダルの中で開くメニューも、モーダルが表示されている間の通知も、手前に見える。

| 重なるもの | Tailwindクラス |
| --- | --- |
| 固定のヘッダー、固定のナビゲーション | `z-10` |
| ドロワー、モーダルと、その暗幕 | `z-40` |
| メニュー、ポップオーバー、ツールチップ | `z-50` |
| 通知 | `z-60` |

モーダルとドロワーの暗幕には、`overlay` のトークンを使う。

影は、手前に重なる要素だけに付ける。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。カードのような、手前に重ならない面には付けない。

## スクロールと表

ページ全体のスクロールは、縦方向だけにする。横にはみ出すときは、固定の幅などの原因を直す。

1件ずつ読む一覧は、768px未満では縦に並べる。行と列を見比べる表は、表のまま保ち、必要なら表の枠の中だけを横にスクロールさせる。

表の縦のスクロールは、ページのスクロールに任せる。横にスクロールする表は、キーボードでも操作できるようにする。

## 並びの揃え

横に並べる要素は、縦の中央で揃える（`items-center`）。アイコンと文字、並べたボタン、見出しの横のバッジが当てはまる。

複数行になる文章の横に置くアイコンは、文章の1行目に揃える。並びを `items-start` にし、アイコンを1行の高さ（`text-sm` なら `h-5`）の枠に入れて、その中で中央に置く。

ボタンの文言は折り返さない（`whitespace-nowrap`）。並べたボタンが1行に収まらないときは、ボタンごと次の行に送る（`flex-wrap`）。

## 押せる範囲

ボタンとリンクは、見た目の大きさとは別に、押せる範囲を決める。押せる範囲は、縦横24px以上にする（WCAG 2.2 AA）。アイコンだけのボタンは、押せる範囲を `size-10`（40px）にする。

## 禁止事項

### ページごとに地色や外側の余白を指定しない

ページごとに、地色、外側の余白、最大幅を書かない。共通レイアウトで1回だけ指定する。

```tsx
// NG：ページごとに書く
<div className="min-h-screen bg-background p-6">…</div>

// OK：共通レイアウトで1回だけ書く
<body className="bg-background text-foreground">
  <Header />
  <main className="p-4 md:p-6">{children}</main>
</body>
```

### 小さな違いのためにブレークポイントを使わない

文字の大きさや余白の小さな調整のために、`sm:` などのブレークポイントを使わない。ブレークポイントは、構成を切り替えるときだけに使う。

```tsx
// NG
<p className="text-sm sm:text-base">ゴミ箱のファイルは、移動してから30日後に完全に削除されます。</p>

// OK：768px以上で2列にする
<div className="grid gap-4 md:grid-cols-2">…</div>
```

### 読み物を画面いっぱいに広げない

読み物や案内のページを、画面の幅いっぱいに広げない。最大幅を決めて、中央に寄せる。

```tsx
// NG
<article>…</article>

// OK
<article className="mx-auto max-w-3xl">…</article>
```

### 一覧や表を狭い最大幅に閉じ込めない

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

### 重なり順を個別の数値で決めない

`z-[9999]` のような任意値や、表にない数値で重なり順を決めない。重なり順の表から選ぶ。

```tsx
// NG
<div className="fixed z-[9999]">…</div>

// OK：通知
<div className="fixed z-60">…</div>
```

### 暗幕に個別の色を使わない

モーダルとドロワーの暗幕に、`bg-black/50` のような生の色を使わない。`overlay` を使う。

```tsx
// NG
<div className="fixed inset-0 bg-black/50" />

// OK
<div className="fixed inset-0 z-40 bg-overlay/50" />
```

### 固定の幅で横にはみ出させない

`w-[1200px]` のような固定の幅を付けて、狭い画面で横にはみ出させない。伸縮する幅にする。

```tsx
// NG
<div className="w-[1200px]">…</div>

// OK
<div className="w-full max-w-6xl">…</div>
```

### はみ出しを隠して済ませない

横にはみ出した要素を、`overflow-x-hidden` で隠して済ませない。はみ出しの原因を直す。

```tsx
// NG
<body className="overflow-x-hidden">…</body>

// OK：はみ出していた固定の幅を直す
<div className="w-full">…</div>
```

### 見比べる表をカードに崩さない

行と列を見比べる表を、狭い画面でカードの並びに崩さない。表のまま保ち、表の枠の中だけを横にスクロールさせる。

```tsx
// NG：768px未満で、行ごとのカードにする
<div className="md:hidden">{rows.map(row => <Card key={row.id}>…</Card>)}</div>
<table className="hidden md:table">…</table>

// OK
<div className="overflow-x-auto">
  <table>…</table>
</div>
```

### 表の中に縦のスクロールを作らない

表に高さを決めて、表の中だけを縦にスクロールさせない。縦のスクロールは、ページに任せる。

```tsx
// NG
<div className="max-h-96 overflow-y-auto">
  <table>…</table>
</div>

// OK
<table>…</table>
```

### 横にスクロールする表を、キーボードで操作できなくしない

横にスクロールする表の枠を、キーボードで操作できないままにしない。`tabIndex={0}` を付けてフォーカスできるようにし、何の表かを伝える。

```tsx
// NG
<div className="overflow-x-auto">
  <table>…</table>
</div>

// OK
<div className="overflow-x-auto" tabIndex={0} role="region" aria-label="ドキュメントの一覧">
  <table>…</table>
</div>
```

### アイコンだけのボタンを小さくしない

アイコンだけのボタンの押せる範囲を、アイコンの大きさに合わせて小さくしない。押せる範囲を `size-10` にする。

```tsx
// NG
<button aria-label="ドキュメントを共有する" className="size-4">
  <ShareIcon className="size-4" />
</button>

// OK
<button aria-label="ドキュメントを共有する" className="inline-flex size-10 items-center justify-center">
  <ShareIcon className="size-4" />
</button>
```

### 画面の高さいっぱいの見出しの領域を作らない

`h-screen` や `min-h-screen` で、画面の高さいっぱいの見出しの領域を作らない。最初の画面に、利用者が使う内容を出す。

```tsx
// NG
<section className="flex h-screen items-center justify-center">
  <h1>最近のドキュメント</h1>
</section>

// OK
<section className="space-y-4">
  <h1>最近のドキュメント</h1>
  <DocumentList />
</section>
```

### ふだんの面に影を付けない

カードのような、手前に重ならない面に影を付けない。境目は枠線か余白で示す。影は、メニューやダイアログだけに使う。

```tsx
// NG
<div className="rounded-lg bg-card p-4 shadow-lg">…</div>

// OK
<div className="rounded-lg border bg-card p-4">…</div>
<div role="menu" className="rounded-lg bg-popover shadow-md">…</div>
```

### 強い影を付けない

`shadow-2xl` のような強い影を付けない。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。

```tsx
// NG
<div role="dialog" className="rounded-lg bg-popover shadow-2xl">…</div>

// OK
<div role="dialog" className="rounded-lg bg-popover shadow-lg">…</div>
```

### 横に並べた要素の縦の位置をずらさない

アイコンと文字のように横に並べる要素を、`items-center` なしで並べない。上に寄って、縦の位置がずれる。

```tsx
// NG
<span className="flex gap-2"><FolderIcon className="size-4" />マイフォルダ</span>

// OK
<span className="flex items-center gap-2"><FolderIcon className="size-4" />マイフォルダ</span>
```

### 複数行の文章の横のアイコンを、中央に置かない

複数行になる文章の横のアイコンを、`items-center` で文章全体の中央に置かない。1行目に揃える。

```tsx
// NG
<div className="flex items-center gap-2">
  <TriangleAlertIcon className="size-4" />
  <p>容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</p>
</div>

// OK
<div className="flex items-start gap-2">
  <span className="flex h-5 items-center"><TriangleAlertIcon className="size-4" /></span>
  <p>容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</p>
</div>
```

### ボタンの文言を折り返さない

狭い幅で、ボタンの中の文言を2行に折り返さない。文言は1行のまま、ボタンの並びごと折り返す。

```tsx
// NG
<div className="flex gap-2">
  <button>キャンセル</button>
  <button>ドキュメントを共有する</button>
</div>

// OK
<div className="flex flex-wrap gap-2">
  <button className="whitespace-nowrap">キャンセル</button>
  <button className="whitespace-nowrap">ドキュメントを共有する</button>
</div>
```
