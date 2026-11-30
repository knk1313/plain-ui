# レイアウト

このドキュメントでは、画面の骨格、幅、重なりと影、スクロール、押せる範囲を決める。

画面の骨格は、アプリの共通レイアウトで決める。ページの地色、外側の余白、最大幅、ナビゲーションの配置を共通にする。外側の余白は、[spacing.md](./spacing.md) の「ページの外周」に従う。

## 幅とレスポンシブ

ブレークポイントは、画面の構成を切り替えるときだけに使う。使うのは `md`（768px）と `lg`（1024px）の2つにする。幅の小さな違いは、折り返しや伸縮で吸収する。ただし、ページの外周の余白（`p-4 md:p-6`）は、`md` で切り替える。

表と一覧の切り替えのように、部品の形を置き場所の幅に合わせて変えるときは、画面の幅ではなく、置き場所の幅で切り替える（コンテナクエリ）。本文の領域に `@container` を付け、部品の側で `@2xl:` のような幅の条件を使う。サイドバーの有無やダイアログの中かどうかで、使える幅が変わるためである。

読み物や案内のページは、最大幅を `max-w-3xl`（768px）にして中央に寄せる。本文の1行の長さは、ページの幅とは別に [typography.md](./typography.md) で決める。

一覧や表は、情報の量に応じて、使える幅をすべて使う。

## 地色、重なり、影

ページの地色は、共通レイアウトで `bg-background` を指定する。カードを使う画面では、地色の `bg-background` とカードの `bg-card` で区別する。

ダイアログ、メニュー、ポップオーバー、トーストは、ブラウザの最前面の層（top layer）に出す。ダイアログはネイティブの `<dialog>` を `showModal()` で開き、メニュー、ポップオーバー、トーストは `popover` 属性で出す（[コンポーネント](./components.md)の「フォーカスを動かす部品の作り方」と「トースト」）。最前面の層に出たものは、ページのどの要素よりも手前に出て、`z-index` が効かない。そのため、ダイアログ、メニュー、ポップオーバー、トーストと、ダイアログの暗幕（`::backdrop`）には、`z-` のクラスを付けない。

最前面の層の中では、後から出したものが手前に重なる。ダイアログの中で開くメニューは、ダイアログより後に開くため、手前に見える。トーストは、ダイアログを開いている間に出しても、手前に見える。

最前面の層に出ないものの重なり順だけを、次のように共通で決める。

| 重なるもの | Tailwindクラス |
| --- | --- |
| 固定のヘッダー、固定のナビゲーション | `z-10` |
| 本文へ移動のリンク（フォーカスしたとき） | `z-50` |

モーダルとドロワーの暗幕には、`overlay` のトークンを使う。

影は、手前に重なる要素だけに付ける。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。カードのような、手前に重ならない面には付けない。

## スクロール

ページ全体のスクロールは、縦方向だけにする。横にはみ出すときは、固定の幅などの原因を直す。表の縦のスクロールも、ページのスクロールに任せる。

## モバイルのレイアウト

画面の幅が768px未満では、内容を上から下へ読めるように並べる。

表を置く場所の幅が足りないときは、表を使わず、一覧を縦に並べる。768px未満では、ほぼいつもこちらになる。各項目は、名前やタイトルを先頭に置き、状態と、判断に必要な情報を続ける。それ以外の補足は、詳細の画面で確かめられるようにする。行ごとの操作のボタンは、その項目の下に並べる。

列を縦に追って見比べる代わりに、並べ替えと絞り込みで、比べたい順に並べられるようにする。一覧に残す情報は、利用者がその画面で比べたり判断したりするのに使うものだけにする。

料金の比較のように、列を縦に追って見比べないと用が足りない表だけは、幅が足りなくても表のまま保つ。その場合は、見出しの行と先頭の列を固定し（`sticky`）、表の枠の中だけを横にスクロールさせ、キーボードでも操作できるようにする。

表にする幅は、表ごとに列の数と中身から決める。列が多い表や、行ごとの操作のボタンを持つ表ほど、広い幅を条件にする（例：一覧の表は `@2xl`、ボタンを持つゴミ箱の表は `@3xl`）。表のときは、タイトルのような長い文字の列だけを折り返す。列の見出し、バッジ、ボタン、日付、数値、フォルダ名のような短い値は、折り返さない（`whitespace-nowrap`）。折り返す列には最小の幅（`min-w-48`）を付け、1文字ずつの細い列にしない。表にできる幅のうち狭い側では、判断にあまり使わない列から隠す（`hidden @3xl:table-cell`）。どの列を隠すかは、利用者がその画面で何を比べるかで決める。

表と縦並びの一覧は、同じデータから表示する。画面の幅が変わっても、並び順と絞り込みの状態を保つ。並び順、絞り込み、ページの状態はURLのクエリに持ち、表と縦並びの一覧のどちらも、そこから読む。件数が多いときのページ送りと、URLのクエリの持ち方は [list.md](./list.md) に書く。

## 並びの揃え

横に並べる要素は、縦の中央で揃える（`items-center`）。アイコンと文字、並べたボタン、見出しの横のバッジが当てはまる。

複数行になる文章の横に置くアイコンは、文章の1行目に揃える。並びを `items-start` にし、アイコンを1行の高さ（`h-lh`）の枠に入れて、その中で中央に置く。1行の高さを `h-5` のような数字で書き写さない。1行の高さは文字の大きさと行間で決まり（`text-sm` と `leading-relaxed` なら22.75px）、数字で書くと、行間を変えたときにアイコンだけが取り残されてずれる。ずれは `pnpm check:alignment` で測れる。

見た目も44pxの部品（アイコンのボタン）を、複数行の文章の横に置くときは、文章の1行目を44pxの高さの行にし（`flex min-h-11 items-center`）、部品と1行目の中央を揃える。2行目からは、その下に続ける。チェックボックスは、見た目の箱（20px）の外へ見えない領域で押せる範囲を広げるため、アイコンと同じく1行目の高さの枠（`h-lh`）に入れて揃える。

アイコンと1行の文字を横に並べるときは、文字を `span` で包み、`text-trim` を付ける。Noto Sans JPは、文字の箱の中で字が上寄りに描かれるため、箱どうしを `items-center` で揃えても、アイコンが字より1px強下に見える。`text-trim` は文字の箱を字の高さに切り詰め、見た目の中央を揃える。対応していないブラウザでは、何も変わらない。

決まった大きさの箱（日付のボタン、ページ番号、件数のバッジ）の中央に、文字や数字だけを置くときも、文字を `span` で包み、`text-trim` を付ける。文字の箱のまま中央に置くと、字の高さの中央が箱の中央からずれる。Noto Sans JPでは、44pxのボタンの数字が1px下に描かれる。このずれは書体が字を描く位置によるもので、`pnpm check:alignment` では測れない。

揃える要素は、`flex` の子として直に置く。`span` のような要素で包まない。包んだ要素の中の `inline-flex` は、文字のベースラインに合わせて置かれ、ほかの要素の中央からずれる。

ボタンの文言は折り返さない（`whitespace-nowrap`）。並べたボタンが1行に収まらないときは、ボタンごと次の行に送る（`flex-wrap`）。

## 押せる範囲

ボタンとリンクは、見た目の大きさとは別に、押せる範囲を決める。ボタン、行の操作、アイコンだけのボタンのように単独で押す要素は、押せる範囲を44×44px（`size-11`）以上にする。アイコンの見た目は小さくても、周りの余白を含めて押せるようにする。WCAG 2.2 AAの24pxは、どうしても44pxを取れない場合の下限とする。

表の行のように、44pxの枠を置くと並びが高くなる場所に置く部品（`Button` の `sm`、`Checkbox`）は、見た目の大きさで並べ、押せる範囲だけを見えない領域（`::after` や、透明に広げた `input`）で44pxに広げる。

## 禁止事項

### 押せる部品と、複数行の文章の1行目をずらさない

決まり：`LAYOUT-001`、検査：`review`

見た目も44pxの部品（アイコンのボタン）を、複数行の文章の横に `items-start` で並べたまま、文章の1行目を部品より低い行にしない。部品の中央と1行目の中央がずれる。1行目を44pxの高さの行にする。

```tsx
// NG：ボタンの中央は上から22px、1行目の中央は上から18px
<li className="flex items-start">
  <Button variant="ghost" size="icon" aria-label="週次の定例の議事録を共有する"><ShareIcon className="size-4" /></Button>
  <div className="py-2">
    <p>週次の定例の議事録</p>
    <p className="text-muted-foreground">マイフォルダ</p>
  </div>
</li>

// OK
<li className="flex items-start">
  <Button variant="ghost" size="icon" aria-label="週次の定例の議事録を共有する"><ShareIcon className="size-4" /></Button>
  <div className="pb-2">
    <p className="flex min-h-11 items-center">週次の定例の議事録</p>
    <p className="text-muted-foreground">マイフォルダ</p>
  </div>
</li>
```

### アイコンと並べる文字の箱を、そのままにしない

決まり：`LAYOUT-002`、検査：`review`

アイコンと1行の文字を `items-center` で並べるとき、文字の箱をそのままにしない。字が箱の中で上寄りのため、アイコンが下にずれて見える。文字を `span` で包み、`text-trim` を付ける。

```tsx
// NG
<button className="inline-flex items-center gap-2"><PlusIcon className="size-4" />追加する</button>

// OK
<button className="inline-flex items-center gap-2"><PlusIcon className="size-4" /><span className="text-trim">追加する</span></button>
```

### 揃える要素を、余分な要素で包まない

決まり：`LAYOUT-003`、検査：`review`

`flex items-center` で並べる要素を、`span` のような要素で包まない。中の `inline-flex` が文字のベースラインに合わせて置かれ、その要素だけが上下にずれる。

```tsx
// NG
<p className="flex items-center gap-2">
  <Badge>未着手</Badge>
  <span><span className="inline-flex items-center gap-1"><AlertCircleIcon className="size-4" />11月13日</span></span>
</p>

// OK
<p className="flex items-center gap-2">
  <Badge>未着手</Badge>
  <span className="inline-flex items-center gap-1"><AlertCircleIcon className="size-4" />11月13日</span>
</p>
```

### ページごとに地色や外側の余白を指定しない

決まり：`LAYOUT-004`、検査：`review`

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

決まり：`LAYOUT-005`、検査：`review`

文字の大きさや余白の小さな調整のために、`sm:` などのブレークポイントを使わない。ブレークポイントは、構成を切り替えるときだけに使う。

```tsx
// NG
<p className="text-sm sm:text-base">ゴミ箱のファイルは、移動してから30日後に完全に削除されます。</p>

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

### 重なり順を個別の数値で決めない

決まり：`LAYOUT-008`、検査：なし（lint の予定）

`z-[9999]` のような任意値や、表にない数値で重なり順を決めない。重なり順の表から選ぶ。

```tsx
// NG
<div className="fixed z-[9999]">…</div>

// OK：固定のヘッダー
<header className="sticky top-0 z-10">…</header>
```

### 最前面の層に出るものに重なり順を付けない

決まり：`LAYOUT-032`、検査：なし（lint の予定）

ダイアログ、メニュー、トーストに、`z-50` のような重なり順のクラスを付けない。最前面の層（top layer）に出るため `z-index` は効かず、効くように見えるクラスが残ると、読む人が重なり順を取り違える。ダイアログは `<dialog>` を `showModal()` で開き、メニューとトーストは `popover` 属性で出す。

```tsx
// NG
<div id="document-menu" popover="auto" role="menu" className="z-50 rounded-lg bg-popover shadow-md">…</div>
<div popover="manual" role="status" className="m-0 inset-auto bottom-4 right-4 z-60">…</div>

// OK
<div id="document-menu" popover="auto" role="menu" className="rounded-lg bg-popover shadow-md">…</div>
<div popover="manual" role="status" className="m-0 inset-auto bottom-4 right-4">…</div>
```

### 暗幕に個別の色を使わない

決まり：`LAYOUT-009`、検査：なし（lint の予定）

モーダルとドロワーの暗幕に、`bg-black/50` のような生の色を使わない。`overlay` を使う。

```tsx
// NG
<dialog className="backdrop:bg-black/50">…</dialog>

// OK
<dialog className="backdrop:bg-overlay/50">…</dialog>
```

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

### アイコンだけのボタンを小さくしない

決まり：`LAYOUT-018`、検査：`review`

アイコンだけのボタンの押せる範囲を、アイコンの大きさに合わせて小さくしない。`size="icon"` のボタンを使い、押せる範囲を `size-11` にする。

```tsx
// NG
<button aria-label="ドキュメントを共有する" className="size-4">
  <ShareIcon className="size-4" />
</button>

// OK
<Button variant="ghost" size="icon" aria-label="ドキュメントを共有する">
  <ShareIcon className="size-4" />
</Button>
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

### ふだんの面に影を付けない

決まり：`LAYOUT-020`、検査：`review`

カードのような、手前に重ならない面に影を付けない。境目は枠線か余白で示す。影は、メニューやダイアログだけに使う。

```tsx
// NG
<div className="rounded-lg bg-card p-4 shadow-lg">…</div>

// OK
<div className="rounded-lg border bg-card p-4">…</div>
<div id="document-menu" popover="auto" role="menu" className="rounded-lg bg-popover shadow-md">…</div>
```

### 強い影を付けない

決まり：`LAYOUT-021`、検査：なし（lint の予定）

`shadow-2xl` のような強い影を付けない。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。

```tsx
// NG
<dialog className="rounded-lg bg-popover shadow-2xl">…</dialog>

// OK
<dialog className="rounded-lg bg-popover shadow-lg">…</dialog>
```

### 横に並べた要素の縦の位置をずらさない

決まり：`LAYOUT-022`、検査：`review`

アイコンと文字のように横に並べる要素を、`items-center` なしで並べない。上に寄って、縦の位置がずれる。

```tsx
// NG
<span className="flex gap-2"><FolderIcon className="size-4" />マイフォルダ</span>

// OK
<span className="flex items-center gap-2"><FolderIcon className="size-4" />マイフォルダ</span>
```

### 複数行の文章の横のアイコンを、中央に置かない

決まり：`LAYOUT-023`、検査：`review`

複数行になる文章の横のアイコンを、`items-center` で文章全体の中央に置かない。1行目に揃える。

```tsx
// NG
<div className="flex items-center gap-2">
  <TriangleAlertIcon className="size-4" />
  <p>容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</p>
</div>

// OK
<div className="flex items-start gap-2">
  <span className="flex h-lh items-center"><TriangleAlertIcon className="size-4" /></span>
  <p>容量が残りわずかです。不要なファイルをゴミ箱に移動してください。</p>
</div>
```

### ボタンの文言を折り返さない

決まり：`LAYOUT-024`、検査：`review`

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

決まり：`LAYOUT-027`、検査：なし（lint の予定）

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

### 押せる要素どうしを詰めすぎない

決まり：`LAYOUT-031`、検査：`review`

ボタンやリンクのように押せる要素どうしを、間をあけずに並べない。押し間違える。間は `gap-2`（8px）以上にする。

```tsx
// NG
<div className="flex">
  <button>キャンセル</button>
  <button>保存する</button>
</div>

// OK
<div className="flex gap-2">
  <button>キャンセル</button>
  <button>保存する</button>
</div>
```

### 箱の中央に置く文字の箱を、そのままにしない

決まり：`LAYOUT-033`、検査：`review`

決まった大きさの箱の中央に、文字や数字だけを置くとき、文字の箱をそのままにしない。字の高さの中央が箱の中央からずれ、並べたときに文字だけが上下に寄って見える。文字を `span` で包み、`text-trim` を付ける。

```tsx
// NG
<button className="inline-flex size-11 items-center justify-center">18</button>

// OK
<button className="inline-flex size-11 items-center justify-center"><span className="text-trim">18</span></button>
```
