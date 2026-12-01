# 余白

このドキュメントでは、余白と間隔の段階と、その付け方、角の丸みを決める。

## 段階

余白と間隔は、次の5段階から選ぶ。

| 段階 | Tailwindクラス | 値 |
| --- | --- | --- |
| XS | `gap-1`、`p-1`、`space-y-1` | 4px |
| S | `gap-2`、`p-2`、`space-y-2` | 8px |
| M | `gap-4`、`p-4`、`space-y-4` | 16px |
| L | `gap-6`、`p-6`、`space-y-6` | 24px |
| LL | `gap-8`、`py-8`、`space-y-8` | 32px |

迷ったらMにする。本文の段落の間も、文字の大きさにかかわらずMにする。

画面の端に固定する要素のセーフエリアの余白（`env(safe-area-inset-*)`）だけは、5段階の外の値として、任意値で書いてよい。

`px-*`、`gap-x-*`、`space-x-*` などの向きのあるクラスも、同じ段階の数字（1、2、4、6、8）だけを使う。

## 使う場所ごとの余白

よく使う場所の余白は、次のように決める。ここにない場所は、近い場所の余白に合わせる。画面の幅で変えるときも、5段階の中で変える。

### ページの外周

ページの外周には、画面の幅が768px未満ではM（16px）、768px以上（`md`）ではL（24px）の余白を付ける。

```tsx
<main className="p-4 md:p-6">…</main>
```

### セクションどうしの間

ページの中のセクションどうしは、親の `space-y-8` で離す。

```tsx
<main className="space-y-8">
  <section>…</section>
  <section>…</section>
</main>
```

### カード、パネルの内側

カードとパネルの内側には、Mの余白を付ける。

```tsx
<div className="rounded-lg border bg-card p-4">…</div>
```

### ダイアログの内側

ダイアログは、カードより1段広いLの余白を付ける。

```tsx
<dialog className="rounded-lg bg-popover p-6">…</dialog>
```

### 見出しと、その下の本文の間

見出しと、その見出しに続く本文は、Sで近づけて1つのまとまりに見せる。

```tsx
<section className="space-y-2">
  <h2>ゴミ箱</h2>
  <p>ゴミ箱のドキュメントは、移動してから30日後に完全に削除されます。</p>
</section>
```

### フォームの項目、ラベルと入力欄

ラベルと入力欄の間はS、フォームの項目どうしの間はMにする。ラベルと入力欄を、隣の項目より近づけることで、どのラベルがどの入力欄のものかが見て分かる。この2つを同じ値にしない。

`Field` は、ラベル、入力欄、エラーをこの形（`space-y-2`）で組む（[components/field.md](./components/field.md)）。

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

### 並べたボタンの間

並べたボタンの間は、親の `gap-2` で離す。

```tsx
<div className="flex gap-2">
  <button>キャンセル</button>
  <button>保存する</button>
</div>
```

ボタングループ（`ButtonGroup`）の中のボタンは、離さずにくっつけて並べる。角の丸みと境目の線は、[くっつけて並べる部品](#くっつけて並べる部品)に従う。

### アイコンと文字の間

アイコンと文字は、親の `gap-2` で離す。

```tsx
<span className="inline-flex items-center gap-2">
  <FolderIcon className="size-4" />
  マイフォルダ
</span>
```

### ボタンの内側

ボタンの内側は、横にM、縦にSの余白を付ける。大きさ（`size`）が `sm` のボタンは横にS、`lg` のボタンは横にLにする。入力欄の内側も、横にM、縦にSにする。

```tsx
<button className="rounded-md px-4 py-2">保存する</button>
```

### 表のセルの内側

表のセルの内側は、ボタンと同じく、横にM、縦にSの余白を付ける。

```tsx
<td className="px-4 py-2">2026年11月24日</td>
```

### バッジの内側

バッジの内側は、横にS、縦にXSの余白を付ける。

```tsx
<span className="rounded-sm px-2 py-1">共有中</span>
```

### チップの内側

チップの内側は、横にSの余白を付ける。外すボタンを置くときは、右だけXSにし、文字とボタンの間もXSにする。高さ32pxのチップの中で、24pxのボタンの上下と右の余白が、同じ4pxになる。

```tsx
<span className="inline-flex h-8 items-center gap-1 rounded-md border pr-1 pl-2">
  状態：共有中
  <button className="size-6 rounded-sm" aria-label="「状態：共有中」の絞り込みを外す">…</button>
</span>
```

## 角の丸み

角の丸みは、基準の値 `--radius` から決めた3段階から選ぶ。`--radius` は8px（`0.5rem`）とする。

| Tailwindクラス | 値 | `--radius` が8pxのとき |
| --- | --- | --- |
| `rounded-lg` | `var(--radius)` | 8px |
| `rounded-md` | `calc(var(--radius) - 2px)` | 6px |
| `rounded-sm` | `calc(var(--radius) - 4px)` | 4px |

部品ごとに、使う角の丸みを次のように決める。

| 部品 | Tailwindクラス |
| --- | --- |
| カード、パネル、ダイアログ、ポップオーバー、ドロップダウン | `rounded-lg` |
| ボタン、入力欄、セレクト、メニューの項目、タブ、チップ | `rounded-md` |
| バッジ、チェックボックス、ツールチップ、コード、チップの外すボタン | `rounded-sm` |
| アバター、ステータスドット、スイッチの溝とつまみ、ラジオボタン、プログレスの棒、手順の番号 | `rounded-full` |

内側に入れる部品は、外側の部品より小さい角の丸みにする。カード（`rounded-lg`）の中のボタンは `rounded-md` にする。

チップは、バッジ（`rounded-sm`）と同じくらいの小ささだが、押して外せる操作の部品なので、ボタンと同じ `rounded-md` にする。角の丸みでも、押せないバッジと見分けられるようにするためである。中の外すボタンは、1段小さい `rounded-sm` にする。

### くっつけて並べる部品

ボタングループのように、部品をすき間なくくっつけて1つのまとまりに見せるときは、まとまりの外側の角だけを、中の部品の角の丸み（ボタンなら `rounded-md`）で丸める。部品どうしが接する内側の角は丸めない。

部品の境目には、`border` の色の1pxの線を1本だけ引く。横に並べるときは2つ目からの部品の左の辺（`border-s`）に、縦に並べるときは2つ目からの部品の上の辺（`border-t`）にだけ付ける。隣り合う2つの部品の両方に線を付けて、2pxの線にしない。

```tsx
// 横に並べる。外側の角だけを丸め、2つ目からの左の辺にだけ線を引く
<div role="group" aria-label="表示の倍率" className="inline-flex [&>button:not(:first-of-type)]:rounded-s-none [&>button:not(:last-of-type)]:rounded-e-none [&>button:not(:first-of-type)]:border-s">
  <button className="rounded-md">縮小する</button>
  <button className="rounded-md">拡大する</button>
</div>
```

ボタンをくっつけて並べるときは、この形を書き写さずに `ButtonGroup` を使う（[コンポーネント](./components/button-group.md)の「ボタングループ」）。

## 禁止事項

### 段階の外の値を使わない

決まり：`SPACING-001`、検査：なし（lint の予定）

`p-[13px]`、`gap-[10px]`、`mt-[18px]` のような任意値や、`p-3`、`gap-5` のような5段階の間の値、`gap-12`、`py-16` のような32pxを超える余白を使わない。表の5段階から選ぶ。

```tsx
// NG：任意値
<div className="p-[13px]">…</div>
<div className="flex gap-[10px]">…</div>
<p className="mt-[18px]">…</p>

// NG：5段階の間の値
<div className="p-3">…</div>
<div className="flex gap-5">…</div>

// NG：32pxを超える余白
<div className="grid gap-12">…</div>
<section className="py-16">…</section>

// OK
<div className="p-4">…</div>
<div className="flex gap-2">…</div>
<div className="grid gap-8">…</div>
<section className="py-8">…</section>
```

### 子要素に余白を配って間隔を作らない

決まり：`SPACING-002`、検査：なし（lint の予定）

子要素に `mt-*` や `mb-*` を付けて、間隔を作らない。間隔は、親要素の `space-y-*` か `gap-*` で作る。

```tsx
// NG
<div>
  <p className="mb-4">週次の定例の議事録</p>
  <p className="mb-4">デザインの方針</p>
</div>

// OK
<div className="space-y-4">
  <p>週次の定例の議事録</p>
  <p>デザインの方針</p>
</div>
```

### 負の余白でずれを直さない

決まり：`SPACING-003`、検査：なし（lint の予定）

`-mt-2` のような負の余白で、レイアウトのずれを補正しない。ずれの元になっている余白の付け方を直す。

```tsx
// NG
<h2 className="-mt-2">最近のドキュメント</h2>

// OK：ずれの元になっていた親の余白を直す
<section className="space-y-4">
  <h2>最近のドキュメント</h2>
</section>
```

### 決まった段階の外の角の丸みを使わない

決まり：`SPACING-004`、検査：なし（lint の予定）

`rounded-[10px]`、`rounded-[6px]` のような任意値や、`rounded-xl`、`rounded-2xl`、`rounded` のような3段階と `rounded-full` のほかの角の丸みを使わない。部品の表から選ぶ。

```tsx
// NG：任意値
<div className="rounded-[10px] border bg-card">…</div>
<button className="rounded-[6px]">保存する</button>

// NG：決まった段階の外の値
<div className="rounded-xl border bg-card">…</div>
<span className="rounded">共有中</span>

// OK
<div className="rounded-lg border bg-card">…</div>
<button className="rounded-md">保存する</button>
<span className="rounded-sm">共有中</span>
```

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
