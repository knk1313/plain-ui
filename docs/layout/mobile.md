# モバイルのレイアウト

画面の幅が768px未満では、内容を上から下へ読めるように並べる。

表を置く場所の幅が足りないときは、表を使わず、一覧を縦に並べる。768px未満では、ほぼいつもこちらになる。各項目は、名前やタイトルを先頭に置き、状態と、判断に必要な情報を続ける。それ以外の補足は、詳細の画面で確かめられるようにする。行ごとの操作のボタンは、その項目の下に並べる。

列を縦に追って見比べる代わりに、並べ替えと絞り込みで、比べたい順に並べられるようにする。一覧に残す情報は、利用者がその画面で比べたり判断したりするのに使うものだけにする。

料金の比較のように、列を縦に追って見比べないと用が足りない表だけは、幅が足りなくても表のまま保つ。その場合は、見出しの行と先頭の列を固定し（`sticky`）、表の枠の中だけを横にスクロールさせ、キーボードでも操作できるようにする。

表にする幅は、表ごとに列の数と中身から決める。列が多い表や、行ごとの操作のボタンを持つ表ほど、広い幅を条件にする（例：一覧の表は `@2xl`、ボタンを持つゴミ箱の表は `@3xl`）。表のときは、タイトルのような長い文字の列だけを折り返す。列の見出し、バッジ、ボタン、日付、数値、フォルダ名のような短い値は、折り返さない（`whitespace-nowrap`）。折り返す列には最小の幅（`min-w-48`）を付け、1文字ずつの細い列にしない。表にできる幅のうち狭い側では、判断にあまり使わない列から隠す（`hidden @3xl:table-cell`）。どの列を隠すかは、利用者がその画面で何を比べるかで決める。

表と縦並びの一覧は、同じデータから表示する。画面の幅が変わっても、並び順と絞り込みの状態を保つ。並び順、絞り込み、ページの状態はURLのクエリに持ち、表と縦並びの一覧のどちらも、そこから読む。件数が多いときのページ送りと、URLのクエリの持ち方は [list.md](../list.md) に書く。

## 禁止事項

### 幅が足りないときに、表を横にスクロールさせない

決まり：`LAYOUT-012`、検査：`review`

表を置く場所の幅が足りないときに、表をそのまま出して、横にスクロールさせない。縦並びの一覧にし、比べるための並べ替えと絞り込みを用意する。列を縦に追って見比べないと用が足りない表だけは、見出しを固定して、表のまま保つ。

```tsx
// NG：幅が足りなくても、横にスクロールする表を出す
<div className="overflow-x-auto">
  <table>…</table>
</div>

// OK：置き場所の幅が足りなければ縦並びの一覧、足りれば表にする
<main className="@container">
  <DocumentList rows={rows} className="@2xl:hidden" />
  <DocumentTable rows={rows} className="hidden @2xl:table" />
</main>
```

### 表の見出しやバッジを折り返さない

決まり：`LAYOUT-014`、検査：`review`

幅が足りない表で、列の見出し、バッジ、ボタン、日付のような短い値を、1文字ずつの縦長に折り返さない。`whitespace-nowrap` を付けて1行に保ち、折り返すのはタイトルのような長い文字の列だけにする。

```tsx
// NG
<th>元のフォルダ</th>
<td><span className="rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">共有中</span></td>

// OK
<th className="whitespace-nowrap">元のフォルダ</th>
<td><span className="whitespace-nowrap rounded-sm bg-info-surface px-2 py-1 text-xs text-info-surface-foreground">共有中</span></td>
```

### 折り返す列を細くしすぎない

決まり：`LAYOUT-015`、検査：`review`

短い値を1行に保ったまま、タイトルのような長い文字の列を、1文字ずつ折り返すほど細くしない。最小の幅（`min-w-48`）を付ける。それでも収まらない幅では、判断にあまり使わない列から隠す。

```tsx
// NG：タイトルの列だけが縮み、1文字ずつ折り返す
<td>週次の定例の議事録</td>
<td className="whitespace-nowrap">12.8 MB</td>

// OK：タイトルの列に最小の幅を付け、置き場所が狭いときはサイズの列を隠す
<td className="min-w-48">週次の定例の議事録</td>
<td className="hidden whitespace-nowrap @3xl:table-cell">12.8 MB</td>
```

### 横にスクロールする表を、キーボードで操作できなくしない

決まり：`LAYOUT-017`、検査：`review`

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

### 画面の高さいっぱいの見出しの領域を作らない

決まり：`LAYOUT-019`、検査：`review`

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

### 1件ずつ読む一覧に、表の列をすべて詰め込まない

決まり：`LAYOUT-025`、検査：`review`

縦並びの一覧に、表のすべての列を並べない。タイトル、状態、判断に必要な情報だけにし、ほかは詳細の画面で見せる。

```tsx
// NG
<li>週次の定例の議事録 / マイフォルダ / 共有中 / 2026年11月24日 / 12.8 MB / 山田</li>

// OK
<li className="space-y-1">
  <a href="/documents/1">週次の定例の議事録</a>
  <p className="flex items-center gap-2 text-xs text-muted-foreground">
    <span className="rounded-sm bg-info-surface px-2 py-1 text-info-surface-foreground">共有中</span>
    2026年11月24日
  </p>
</li>
```

### 画面の幅で並び順や絞り込みを失わない

決まり：`LAYOUT-026`、検査：`review`

表と縦並びの一覧を、別々のデータや状態から表示しない。幅が変わったときに、並び順や絞り込みが元に戻ってしまう。

```tsx
// NG：それぞれが自分で並べ替えの状態を持つ
<DocumentTable sort={tableSort} />
<DocumentList sort={listSort} />

// OK：同じデータと状態から表示する
const rows = sortAndFilter(documents, sort, filter);
<DocumentTable rows={rows} className="hidden @2xl:table" />
<DocumentList rows={rows} className="@2xl:hidden" />
```

### 画面の高さに `h-screen` を使わない

決まり：`LAYOUT-027`、検査：`lint:layout`

画面の高さいっぱいの要素に、`h-screen`（`100vh`）を使わない。スマートフォンでは、アドレスバーの分だけはみ出す。`h-dvh` か `min-h-dvh` を使う。

```tsx
// NG
<div className="flex h-screen flex-col">…</div>

// OK
<div className="flex h-dvh flex-col">…</div>
```

### 固定した要素をセーフエリアに重ねない

決まり：`LAYOUT-028`、検査：`review`

画面の下に固定するボタンやトーストを、ホームバーや画面の角の下に重ねない。セーフエリアの分の余白を足す。

```tsx
// NG
<div className="fixed inset-x-0 bottom-0 p-4">…</div>

// OK
<div className="fixed inset-x-0 bottom-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">…</div>
```

### 固定する要素を増やしすぎない

決まり：`LAYOUT-029`、検査：`review`

768px未満で、ヘッダー、タブ、下部のボタンのように、固定する要素を上下に重ねない。読める範囲が狭くなる。固定するのは、上と下で1つずつまでにする。

```tsx
// NG
<header className="sticky top-0">…</header>
<nav className="sticky top-14">…</nav>
<div className="fixed bottom-16">…</div>
<div className="fixed bottom-0">…</div>

// OK
<header className="sticky top-0">…</header>
<div className="fixed inset-x-0 bottom-0">…</div>
```

### ダイアログの中身を画面からはみ出させない

決まり：`LAYOUT-030`、検査：`review`

768px未満で、ダイアログの中身を画面からはみ出させない。画面の端に余白を残し、ダイアログの高さと幅をその中に収めて、中身だけをスクロールさせる。`max-h-none` で `<dialog>` の高さの上限を外すと、中身の多いダイアログが画面の下にはみ出し、閉じるボタンや実行のボタンに届かなくなる。

```tsx
// NG
<dialog className="max-h-none rounded-lg bg-popover p-6">…</dialog>

// OK：上下左右に16pxずつ余白を残す
<dialog className="max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg bg-popover p-6">…</dialog>
```
