# 並びの揃え

横に並べる要素は、縦の中央で揃える（`items-center`）。アイコンと文字、並べたボタン、見出しの横のバッジが当てはまる。

複数行になる文章の横に置くアイコンは、文章の1行目に揃える。並びを `items-start` にし、アイコンを1行の高さ（`h-lh`）の枠に入れて、その中で中央に置く。1行の高さを `h-5` のような数字で書き写さない。1行の高さは文字の大きさと行間で決まり（`text-sm` と `leading-relaxed` なら22.75px）、数字で書くと、行間を変えたときにアイコンだけが取り残されてずれる。ずれは `pnpm check:alignment` で測れる。

見た目も44pxの部品（アイコンのボタン）を、複数行の文章の横に置くときは、文章の1行目を44pxの高さの行にし（`flex min-h-11 items-center`）、部品と1行目の中央を揃える。2行目からは、その下に続ける。チェックボックスは、見た目の箱（20px）の外へ見えない領域で押せる範囲を広げるため、アイコンと同じく1行目の高さの枠（`h-lh`）に入れて揃える。ラベルの文字と組み合わせた `Checkbox` と `Radio`、`AccordionItem` の開閉の行も、同じ形にする。印やアイコンを1行目の高さの枠（`h-lh`）に入れて文字と `items-start` で並べ、その組を44pxの行（`flex min-h-11 items-center`）の中央に置く。1行のときは行の中央に、折り返したときは1行目に揃い、押せる範囲は行の全体で44px以上を保つ。

アイコンと1行の文字を横に並べるときは、文字を `span` で包み、`text-trim` を付ける。Noto Sans JPは、文字の箱の中で字が上寄りに描かれるため、箱どうしを `items-center` で揃えても、アイコンが字より1px強下に見える。`text-trim` は文字の箱を字の高さに切り詰め、見た目の中央を揃える。対応していないブラウザでは、何も変わらない。

決まった大きさの箱（日付のボタン、ページ番号、件数のバッジ）の中央に、文字や数字だけを置くときも、文字を `span` で包み、`text-trim` を付ける。文字の箱のまま中央に置くと、字の高さの中央が箱の中央からずれる。Noto Sans JPでは、44pxのボタンの数字が1px下に描かれる。このずれは書体が字を描く位置によるもので、`pnpm check:alignment` では測れない。

揃える要素は、`flex` の子として直に置く。`span` のような要素で包まない。包んだ要素の中の `inline-flex` は、文字のベースラインに合わせて置かれ、ほかの要素の中央からずれる。

ボタンの文言は折り返さない（`whitespace-nowrap`）。並べたボタンが1行に収まらないときは、ボタンごと次の行に送る（`flex-wrap`）。文言が2行になっていないかは、`pnpm check:alignment` で測れる。

見出しや名前と、文言のあるボタンは、1行に収まるときだけ横に並べる。収まらないときは、ボタンを文字の下に送る。この並びは `ActionRow` で組む（[文字と操作の行](../components/action-row.md)）。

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
  <p>容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</p>
</div>

// OK
<div className="flex items-start gap-2">
  <span className="flex h-lh items-center"><TriangleAlertIcon className="size-4" /></span>
  <p>容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。</p>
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

### 複数行の見出しや名前の横に、文言のあるボタンを並べない

決まり：`LAYOUT-034`、検査：`review`

見出しや名前が2行以上になる幅で、文言のあるボタンを横に残さない。ボタンが幅を取って文字の行がさらに増え、縦に長い文字の横に1行のボタンが浮いて見える。アイコンだけのボタンは幅を取らないので、横に残してよい。

```tsx
// NG：題が長いと、題だけが縮んで3行になる
<div className="flex items-center justify-between gap-4">
  <h2>{document.title}</h2>
  <Button>共有する</Button>
</div>

// OK
<ActionRow actions={<Button>共有する</Button>}>
  <h2>{document.title}</h2>
</ActionRow>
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
