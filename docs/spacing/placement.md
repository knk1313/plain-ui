# 使う場所ごとの余白

よく使う場所の余白は、次のように決める。ここにない場所は、近い場所の余白に合わせる。画面の幅で変えるときも、5段階の中で変える。

## ページの外周

ページの外周には、画面の幅が768px未満ではM（16px）、768px以上（`md`）ではL（24px）の余白を付ける。

```tsx
<main className="p-4 md:p-6">…</main>
```

## セクションどうしの間

ページの中のセクションどうしは、親の `space-y-8` で離す。

```tsx
<main className="space-y-8">
  <section>…</section>
  <section>…</section>
</main>
```

## カード、パネルの内側

カードとパネルの内側には、Mの余白を付ける。

```tsx
<div className="rounded-lg border bg-card p-4">…</div>
```

## ダイアログの内側

ダイアログは、カードより1段広いLの余白を付ける。

```tsx
<dialog className="rounded-lg bg-popover p-6">…</dialog>
```

## 見出しと、その下の本文の間

見出しと、その見出しに続く本文は、Sで近づけて1つのまとまりに見せる。

```tsx
<section className="space-y-2">
  <h2>ゴミ箱</h2>
  <p>ゴミ箱のドキュメントは、移動してから30日後に完全に削除されます。</p>
</section>
```

## フォームの項目、ラベルと入力欄

ラベルと入力欄の間はS、フォームの項目どうしの間はMにする。ラベルと入力欄を、隣の項目より近づけることで、どのラベルがどの入力欄のものかが見て分かる。この2つを同じ値にしない。

`Field` は、ラベル、入力欄、エラーをこの形（`space-y-2`）で組む（[components/field.md](../components/field.md)）。

```tsx
<form className="space-y-4">
  <div className="space-y-2">
    <Label htmlFor="title">タイトル</Label>
    <Input id="title" />
  </div>
  <div className="space-y-2">
    <Label htmlFor="folder">保存先のフォルダ</Label>
    <Select id="folder" placeholder="選択してください">{folderOptions}</Select>
  </div>
</form>
```

## 並べたボタンの間

並べたボタンの間は、親の `gap-2` で離す。

```tsx
<div className="flex gap-2">
  <button>キャンセル</button>
  <button>保存する</button>
</div>
```

ボタングループ（`ButtonGroup`）の中のボタンは、離さずにくっつけて並べる。角の丸みと境目の線は、[くっつけて並べる部品](#くっつけて並べる部品)に従う。

## アイコンと文字の間

アイコンと文字は、親の `gap-2` で離す。

```tsx
<span className="inline-flex items-center gap-2">
  <FolderIcon className="size-4" />
  マイフォルダ
</span>
```

## ボタンの内側

ボタンの内側は、横にM、縦にSの余白を付ける。大きさ（`size`）が `sm` のボタンは横にS、`lg` のボタンは横にLにする。入力欄の内側も、横にM、縦にSにする。

```tsx
<button className="rounded-md px-4 py-2">保存する</button>
```

## 表のセルの内側

表のセルの内側は、ボタンと同じく、横にM、縦にSの余白を付ける。

```tsx
<td className="px-4 py-2">2026年11月24日</td>
```

## バッジの内側

バッジの内側は、横にS、縦にXSの余白を付ける。

```tsx
<span className="rounded-sm px-2 py-1">共有中</span>
```

## チップの内側

チップの内側は、横にSの余白を付ける。外すボタンを置くときは、右だけXSにし、文字とボタンの間もXSにする。外すボタンの上下と右の余白が、同じ4pxになる。チップの高さと外すボタンの大きさは、[components/chip.md](../components/chip.md) に書く。

```tsx
<span className="inline-flex h-8 items-center gap-1 rounded-md border pr-1 pl-2">
  状態：共有中
  <button className="size-6 rounded-sm" aria-label="「状態：共有中」の絞り込みを外す">…</button>
</span>
```

## くっつけて並べる部品

ボタングループのように、部品をすき間なくくっつけて1つのまとまりに見せるときは、まとまりの外側の角だけを、中の部品の角の丸み（ボタンなら `rounded-md`）で丸める。部品どうしが接する内側の角は丸めない。

部品の境目には、`border` の色の1pxの線を1本だけ引く。横に並べるときは2つ目からの部品の左の辺（`border-s`）に、縦に並べるときは2つ目からの部品の上の辺（`border-t`）にだけ付ける。隣り合う2つの部品の両方に線を付けて、2pxの線にしない。

```tsx
// 横に並べる。外側の角だけを丸め、2つ目からの左の辺にだけ線を引く
<div role="group" aria-label="表示の倍率" className="inline-flex [&>button:not(:first-of-type)]:rounded-s-none [&>button:not(:last-of-type)]:rounded-e-none [&>button:not(:first-of-type)]:border-s">
  <button className="rounded-md">縮小する</button>
  <button className="rounded-md">拡大する</button>
</div>
```

ボタンをくっつけて並べるときは、この形を書き写さずに `ButtonGroup` を使う（[コンポーネント](../components/button-group.md)の「ボタングループ」）。

## 禁止事項

### すべての塊をカードにしない

決まり：`SPACING-005`、検査：`review`

まとまりごとに、枠、影、角の丸みを付けてカードにしない。すべてがカードだと、どれが大事か分からなくなる。区切りは余白で作り、カードは1つの対象をまとめて見せるときだけに使う。

```tsx
// NG
<section className="space-y-4">
  <div className="rounded-lg border bg-card p-4 shadow">最近のドキュメント</div>
  <div className="rounded-lg border bg-card p-4 shadow">最後に開いた10件を表示します。</div>
  <div className="rounded-lg border bg-card p-4 shadow">ドキュメントを作成する</div>
</section>

// OK
<section className="space-y-4">
  <div className="space-y-2">
    <h2>最近のドキュメント</h2>
    <p>最後に開いた10件を表示します。</p>
  </div>
  <div className="flex gap-2">
    <button>ドキュメントを作成する</button>
  </div>
</section>
```

### ラベルと入力欄の間を、項目どうしの間と同じにしない

決まり：`SPACING-006`、検査：`review`

ラベルと入力欄の間と、フォームの項目どうしの間を、同じ値にしない。同じだと、ラベルが上の入力欄のものか、下の入力欄のものかが分からなくなる。

```tsx
// NG
<form className="space-y-4">
  <Label htmlFor="title">タイトル</Label>
  <Input id="title" />
  <Label htmlFor="folder">保存先のフォルダ</Label>
  <Select id="folder" placeholder="選択してください">{folderOptions}</Select>
</form>

// OK
<form className="space-y-4">
  <div className="space-y-2">
    <Label htmlFor="title">タイトル</Label>
    <Input id="title" />
  </div>
  <div className="space-y-2">
    <Label htmlFor="folder">保存先のフォルダ</Label>
    <Select id="folder" placeholder="選択してください">{folderOptions}</Select>
  </div>
</form>
```

### くっつけた部品の内側の角を丸めず、境目の線を二重にしない

決まり：`SPACING-007`、検査：`review`

くっつけて並べた部品の、接する内側の角を丸めない。また、境目の線を隣り合う2つの部品の両方に付けない。内側の角が丸いと、すき間が空いて1つのまとまりに見えない。両方に線を付けると、境目だけが2pxになり、外側の枠より太く見える。

```tsx
// NG：内側の角も丸め、どのボタンにも左右の線を付ける
<div role="group" aria-label="表示の倍率" className="inline-flex">
  <button className="rounded-md border-x">縮小する</button>
  <button className="rounded-md border-x">拡大する</button>
</div>

// OK：外側の角だけを丸め、境目の線は後ろの部品の前の辺にだけ付ける
<ButtonGroup aria-label="表示の倍率">
  <Button>縮小する</Button>
  <Button>拡大する</Button>
</ButtonGroup>
```
