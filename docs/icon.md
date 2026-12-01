# アイコン

このドキュメントでは、使うアイコンのセット、大きさ、描き足すときの決まりを決める。

アイコンは、[Lucide](https://lucide.dev/)を使う。Plain UIのパッケージが `lucide-react` を含み、`@knk1313/plain-ui/icons` から読み込めるようにしている。Lucideにないアイコンだけを、このドキュメントの決まりに沿ってSVGで描き足す。描き足すときは、Lucideのアイコンと同じ大きさで並べ、線の太さ、角の丸み、余白がそろって見えるかを確かめる。

## グリッドと線

ここに書く線と形の決まりは、Lucideの決まりと同じにしてある。描き足すアイコンも、この決まりで描く。

基準は `viewBox="0 0 24 24"` にし、表示する大きさは16px、20px、24px（`size-4`、`size-5`、`size-6`）にする。`text-sm` の文字と並べるときは `size-4`、`text-base` の文字と並べるときは `size-5`、見出しのような大きな文字と並べるときは `size-6` を使う。`text-xs` の文字には、アイコンを並べない。アイコンが要る行は、`text-sm` にする。アイコンと並べる文字には、`text-trim` を付ける（[layout/alignment.md](./layout/alignment.md) の「並びの揃え」）。

ただし、文の中に入れるアイコン（`TextLink` の外部のサイトの印のように、文字と一緒に折り返すもの）は、周りの文字の大きさが決まっていないので、文字の大きさに合わせて `size-[1.25em]` にする。`text-base` の文では `size-5` と同じ20pxになる。

線画は、線の太さを2にし、線の端と角を丸くする（`strokeWidth={2}`、`strokeLinecap="round"`、`strokeLinejoin="round"`）。細部がつぶれる場合は、線の太さを変える前に、形を単純にする。

外周の余白をそろえる。矢印や三角形のように、グリッドの上では中央でも片寄って見える形は、見た目の中心に合わせて微調整する。

## 形と状態

同じ意味には、同じ形を使う。よく使う操作は、矢印や閉じる印のような、見慣れた形から描く。

線画と塗りの両方を作る場合は、輪郭と向きをそろえる。選択の状態で切り替えても、同じアイコンだと分かる形にする。

16pxで表示して、隙間がつぶれず、似たアイコンと見分けられるかを確かめる。

## 使い方と実装

アイコンの色と大きさは、使う画面でクラスを付けて指定する。描き足すアイコンも、線と塗りに `currentColor` を使い、大きさは呼び出す側で決められるようにする。描き足したSVGは、Plain UIの `icons` に足し、`@knk1313/plain-ui/icons` から読み込めるようにする。

ラベルと同じ意味を伝えるアイコンは、`aria-hidden="true"` で読み上げから外す。

```tsx
// Lucideのアイコンを使う
import { FolderIcon } from "@knk1313/plain-ui/icons";

<span className="inline-flex items-center gap-2 text-sm">
  <FolderIcon className="size-4 text-icon" aria-hidden="true" />
  マイフォルダ
</span>

// Lucideにないアイコンを描き足す
export function WorkspaceIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      …
    </svg>
  );
}
```

## 禁止事項

### 小さな文字に、アイコンを並べない

決まり：`ICON-001`、検査：`review`

`text-xs`（12px）の文字の横に、アイコンを並べない。いちばん小さなアイコン（`size-4`、16px）でも文字の行より高くなり、並びがずれて見える。アイコンが要る行は、`text-sm` にする。

```tsx
// NG
<p className="flex items-center gap-1 text-xs"><AlertCircleIcon aria-hidden="true" className="size-4" />期限切れ</p>

// OK
<p className="flex items-center gap-1 text-sm"><AlertCircleIcon aria-hidden="true" className="size-4" />期限切れ</p>
```

### 線の太さをアイコンごとに変えない

決まり：`ICON-002`、検査：なし（lint の予定）

アイコンによって、線の太さを1.5や2.5に変えない。すべて2にそろえる。

```tsx
// NG
<FolderIcon strokeWidth={1.5} />
<TrashIcon strokeWidth={2.5} />

// OK：Lucideの既定の2のまま使う
<FolderIcon />
<TrashIcon />
```

### 細部のつぶれを線の細さで済ませない

決まり：`ICON-003`、検査：`review`

16pxで細部がつぶれるときに、そのアイコンだけ線を細くして済ませない。形を単純にする。

```tsx
// NG：細かい歯車の歯を残したまま、線を細くする
<svg viewBox="0 0 24 24" strokeWidth={1}>…</svg>

// OK：歯の数を減らし、線の太さは2のまま
<svg viewBox="0 0 24 24" strokeWidth={2}>…</svg>
```

### 同じ意味に違う形を使わない

決まり：`ICON-004`、検査：`review`

同じ操作に、画面によって違うアイコンを使わない。

```tsx
// NG：画面によって、ゴミ箱に移動するアイコンが違う
<button><TrashIcon aria-hidden="true" />ゴミ箱に移動する</button>
<button><XIcon aria-hidden="true" />ゴミ箱に移動する</button>

// OK
<button><TrashIcon aria-hidden="true" />ゴミ箱に移動する</button>
<button><TrashIcon aria-hidden="true" />ゴミ箱に移動する</button>
```

### 選択の状態で別の形に差し替えない

決まり：`ICON-005`、検査：`review`

選択の状態に合わせて、線画と塗りを切り替えるときに、輪郭や向きの違う形にしない。

```tsx
// NG：お気に入りの前と後で、形が違う
{starred ? <HeartIcon fill="currentColor" /> : <StarIcon />}

// OK：同じアイコンの線画と塗り
<StarIcon fill={starred ? "currentColor" : "none"} />
```

### 色を直接書かない

決まり：`ICON-006`、検査：なし（lint の予定）

アイコンに、`color="#333"` や `stroke="#333"` のような色を直接書かない。トークンのクラスで色を付ける。

```tsx
// NG
<FolderIcon color="#333333" />
<svg viewBox="0 0 24 24" stroke="#333333">…</svg>

// OK
<FolderIcon className="text-icon" />
<svg viewBox="0 0 24 24" stroke="currentColor">…</svg>
```

### 大きさを属性で書かない

決まり：`ICON-007`、検査：なし（lint の予定）

アイコンの大きさを、`size={18}` や `width="24"` のような属性で書かない。`size-*` のクラスで指定する。

```tsx
// NG
<FolderIcon size={18} />
<svg viewBox="0 0 24 24" width="24" height="24">…</svg>

// OK
<FolderIcon className="size-4" />
```

### 決まった大きさの外を使わない

決まり：`ICON-008`、検査：なし（lint の予定）

`size-[18px]` や `size-7` のような、16px、20px、24pxのほかの大きさを使わない。

```tsx
// NG
<FolderIcon className="size-[18px]" />
<FolderIcon className="size-7" />

// OK
<FolderIcon className="size-4" />
```

### 同じSVGを画面ごとに書かない

決まり：`ICON-009`、検査：なし（lint の予定）

Lucideのアイコンや描き足したアイコンのSVGを、画面ごとに書き写さない。`@knk1313/plain-ui/icons` から読み込む。

```tsx
// NG
<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4…" /></svg>

// OK
<FolderIcon className="size-4" />
```

### ラベルと同じ意味のアイコンを読み上げない

決まり：`ICON-010`、検査：`review`

文字のラベルと並んでいるアイコンを、読み上げに残さない。`aria-hidden="true"` で外す。

```tsx
// NG
<button><TrashIcon role="img" aria-label="ゴミ箱" />ゴミ箱に移動する</button>

// OK
<button><TrashIcon aria-hidden="true" />ゴミ箱に移動する</button>
```

### 絵文字をアイコンの代わりにしない

決まり：`ICON-011`、検査：なし（lint の予定）

絵文字を、アイコンの代わりに使わない。OSによって形と色が変わり、ほかのアイコンとそろわない。

```tsx
// NG
<span>📁 マイフォルダ</span>

// OK
<span className="inline-flex items-center gap-2"><FolderIcon aria-hidden="true" className="size-4" />マイフォルダ</span>
```

### 複数のアイコンのセットを混ぜない

決まり：`ICON-012`、検査：なし（lint の予定）

Lucideのほかのアイコンのライブラリを、混ぜて使わない。線の太さや角の丸みがそろわなくなる。Lucideにないアイコンは、この決まりに沿って描き足す。

```tsx
// NG
import { FolderIcon } from "@knk1313/plain-ui/icons";
import { TrashIcon } from "@heroicons/react/24/outline";

// OK
import { FolderIcon, TrashIcon } from "@knk1313/plain-ui/icons";
```

### アイコンを色の付いた丸で飾らない

決まり：`ICON-013`、検査：`review`

アイコンを、`bg-blue-100 rounded-full p-2` のような色の付いた丸や四角の中に入れて飾らない。

```tsx
// NG
<div className="rounded-full bg-blue-100 p-2">
  <FolderIcon className="size-6 text-blue-600" />
</div>

// OK
<FolderIcon className="size-6 text-icon" />
```
