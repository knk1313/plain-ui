# 状態の見た目

フォーカスは、`focus-visible:ring-2 focus-visible:ring-ring` で示す。マウスで押したときには出さず、キーボードで移動したときに出す。

hoverでは、面の色だけを変える。主要なボタンは `hover:bg-primary/90`、`secondary` の面のボタンは `hover:bg-muted` にする。面のないボタン、メニューの項目、一覧の行は、薄い `hover:bg-secondary` にし、選択中の色（`accent`）と見分けられるようにする。hoverと押せない状態の不透明度は、状態を示すためのもので、文字を薄くしたり面を透かしたりする使い方には当たらない。hoverは押せることを補う表示なので、hoverでしか見えない情報や操作を作らない。タッチの画面にはhoverがない。

押せない状態は、不透明度を下げ、カーソルを禁止の形にして示す（`opacity-50`、`cursor-not-allowed`）。ボタンは、`Button` の `disabled` で押せなくする。`Button` は `disabled` の属性ではなく `aria-disabled` で描き、フォーカスは止めたまま、押す操作と送信だけを止める。`disabled` の属性にすると、フォーカスが止まらず、押せないことも理由も読み上げで伝わらない。押せない状態にするときは、押せない理由を近くに書き（`text-sm text-muted-foreground`）、`aria-describedby` でボタンに結ぶ。処理中は、ボタンの中の「保存中」のような文言が理由になる。理由を書けないなら、押せるままにして、押したときに足りないものを伝える。権限や対象の状態によって使えない操作は、[権限と状態による出し分け](./permissions.md#権限と状態による出し分け)に従う。

マウスのカーソルは、押せる要素で指の形（`cursor-pointer`）、押せない状態で `cursor-not-allowed`、ドラッグできる要素で `cursor-grab`（つかんでいる間は `cursor-grabbing`）にする。ボタンの指の形は `tokens.css` が既定にしているので、ボタンごとに書かなくてよい。タッチの画面にはカーソルがないので、カーソルの形だけで押せることや状態を伝えない。

状態が変わっても、要素の幅と位置を変えない。文言が変わるボタンは、長いほうの文言の幅を保つ。横に並ぶタブのように、太さを変えると幅が変わる要素は、選択の状態を線と色で示し、文字の太さは変えない。

## 禁止事項

### hoverでしか見えない操作を作らない

決まり：`INTERACTION-007`、検査：`review`

hoverしたときだけ現れるボタンを作らない。タッチの画面では押せず、キーボードでも見つけにくい。

```tsx
// NG
<li className="group">
  週次の定例の議事録
  <Button variant="danger" className="opacity-0 group-hover:opacity-100">ゴミ箱に移動する</Button>
</li>

// OK：行の操作は、いつも見えるメニューのボタンにまとめる
<li>
  週次の定例の議事録
  <Menu label="週次の定例の議事録の操作" icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
    <MenuItem onClick={rename}>タイトルを変更する</MenuItem>
    <MenuSeparator />
    <MenuItem variant="danger" onClick={moveToTrash}>ゴミ箱に移動する</MenuItem>
  </Menu>
</li>
```

### 理由を書かずに押せなくしない

決まり：`INTERACTION-008`、検査：`review`

送信のボタンは、理由の説明なしで押せなくしない。押せるまま残し、押したら足りないものを伝える。押したときに入力を確かめる決まりは、[form.md](../form.md) に書く。

```tsx
// NG
<Button disabled={!isValid}>ドキュメントを共有する</Button>

// OK
<Button onClick={submit}>ドキュメントを共有する</Button>
// 押したときに「共有するメールアドレスを入力してください。」と入力欄の下に出す
```

権限がなくて使えない操作は、次の「権限を得られる操作を、隠したり理由なしで押せなくしたりしない」に従う。

### hoverで大きくしたり浮かせたりしない

決まり：`INTERACTION-010`、検査：`lint:interaction`

hoverしたときに、`hover:scale-105` や `hover:-translate-y-1` で要素を大きくしたり浮かせたりしない。周りの配置がずれて見え、押す位置も変わる。

```tsx
// NG
<div className="rounded-lg border bg-card transition-all hover:-translate-y-1 hover:scale-105 hover:shadow-xl">…</div>

// OK
<Card>…</Card>
```

### フォーカスの表示を消さない

決まり：`INTERACTION-013`、検査：`lint:interaction`

`outline-none` だけを書いて、フォーカスの表示を消さない。消すなら、`ring` で代わりの表示を付ける。CSSで書くときは、同じ要素か、その `::after` か、外側の箱に、`outline` か `box-shadow` で輪を描く。

```tsx
// NG
<button className="outline-none">保存する</button>

// OK
<button className="outline-none focus-visible:ring-2 focus-visible:ring-ring">保存する</button>
```

```css
/* NG */
.card a:focus-visible { outline: none; }

/* OK：押せる範囲を広げた ::after に、輪を描く */
.card a:focus-visible { outline: none; }
.card a:focus-visible::after { outline: 2px solid var(--ring); }
```

### 状態で幅を変えない

決まり：`INTERACTION-014`、検査：`review`

「保存する」から「保存中」のように文言が変わるときに、ボタンの幅を変えない。周りの要素がずれる。長いほうの文言を見えないまま重ねて、幅を保つ。`Button` では、`pending` と `pendingLabel` を使えば、部品が重ねる。

```tsx
// NG
<Button>{saving ? "保存中" : "保存する"}</Button>

// OK：pending を使う。Button が2つの文言を重ね、長いほうの幅を保つ
<Button pending={saving} pendingLabel="保存中">保存する</Button>
```

### 横に並ぶ要素の太さを、選択で変えない

決まり：`INTERACTION-015`、検査：`review`

横に並ぶタブなどで、選択した項目だけを `font-semibold` にしない。文字の幅が変わり、隣の項目がずれる。選択は線と色で示す。

```tsx
// NG
<a role="tab" aria-selected="true" className="font-semibold">内容</a>
<a role="tab" aria-selected="false" className="font-normal">履歴</a>

// OK：Tab を使う。選択は、文字の太さを変えずに、下の線と文字の色で示す
<Tabs value={tab} onChange={setTab}>
  <TabList aria-label="ドキュメント">
    <Tab value="content">内容</Tab>
    <Tab value="history">履歴</Tab>
  </TabList>
  …
</Tabs>
```

### 押せない要素を指の形にしない

決まり：`INTERACTION-016`、検査：`review`

押しても何も起きない要素に、`cursor-pointer` を付けない。押せると思わせてしまう。

```tsx
// NG
<div className="cursor-pointer rounded-lg border bg-card p-4">…</div>

// OK
<Card>…</Card>
```

### 処理中をカーソルだけで示さない

決まり：`INTERACTION-017`、検査：`review`

処理中を、`cursor-wait` だけで示さない。タッチの画面では見えず、読み上げでも伝わらない。押した場所の近くで、文言とスピナーで示す。

```tsx
// NG
<body className="cursor-wait">…</body>

// OK
<Button pending pendingLabel="保存中">保存する</Button>
```

### ドラッグできる要素のカーソルを、ふつうの矢印のままにしない

決まり：`INTERACTION-018`、検査：`review`

ドラッグで並べ替えられる要素を、ふつうの矢印のカーソルのままにしない。つかめることが分からない。

```tsx
// NG
<li draggable>…</li>

// OK
<li draggable className="cursor-grab active:cursor-grabbing">…</li>
```
