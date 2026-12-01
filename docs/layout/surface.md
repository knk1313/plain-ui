# 地色、重なり、影

ページの地色は、共通レイアウトで `bg-background` を指定する。カードを使う画面では、地色の `bg-background` とカードの `bg-card` で区別する。

ダイアログ（ドロワーを含む）、メニュー、ポップオーバー、ツールチップ、トースト、コンボボックスの候補の一覧は、ブラウザの最前面の層（top layer）に出す。ダイアログはネイティブの `<dialog>` を `showModal()` で開き、メニュー、ポップオーバー、ツールチップ、トースト、コンボボックスの候補の一覧は `popover` 属性で出す（[フォーカスを動かす部品の作り方](../components/focus.md)、[トースト](../components/toast.md)）。最前面の層に出たものは、ページのどの要素よりも手前に出て、`z-index` が効かない。そのため、これらと、ダイアログの暗幕（`::backdrop`）には、`z-` のクラスを付けない。

最前面の層の中では、後から出したものが手前に重なる。ダイアログの中で開くメニューは、ダイアログより後に開くため、手前に見える。トーストは、ダイアログを開いている間に出しても、手前に見える。

最前面の層に出ないものの重なり順だけを、次のように共通で決める。

| 重なるもの | Tailwindクラス |
| --- | --- |
| 固定のヘッダー、固定のナビゲーション | `z-10` |
| 本文へ移動のリンク（フォーカスしたとき） | `z-50` |

モーダルとドロワーの暗幕には、`overlay` のトークンを使う。

影は、手前に重なる要素だけに付ける。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。カードのような、手前に重ならない面には付けない。

## 禁止事項

### ページごとに地色や外側の余白を指定しない

決まり：`LAYOUT-004`、検査：`review`

ページごとに、地色、外側の余白、最大幅を書かない。共通レイアウトで1回だけ指定する。

```tsx
// NG：ページごとに書く
<div className="min-h-screen bg-background p-6">…</div>

// OK：共通レイアウトで1回だけ書く
<body className="bg-background text-foreground">
  <Header brand="Plain Docs" nav={<NavItems />} />
  <main className="p-4 md:p-6">{children}</main>
</body>
```

### 重なり順を個別の数値で決めない

決まり：`LAYOUT-008`、検査：`lint:layout`

`z-[9999]` のような任意値や、表にない数値で重なり順を決めない。重なり順の表から選ぶ。

```tsx
// NG
<div className="fixed z-[9999]">…</div>

// OK：固定のヘッダー
<header className="sticky top-0 z-10">…</header>
```

### 最前面の層に出るものに重なり順を付けない

決まり：`LAYOUT-032`、検査：`lint:layout`

ダイアログ、メニュー、ポップオーバー、ツールチップ、トーストに、`z-50` のような重なり順のクラスを付けない。最前面の層（top layer）に出るため `z-index` は効かず、効くように見えるクラスが残ると、読む人が重なり順を取り違える。ダイアログは `<dialog>` を `showModal()` で開き、メニュー、ポップオーバー、ツールチップ、トーストは `popover` 属性で出す。

```tsx
// NG
<div id="document-menu" popover="auto" role="menu" className="z-50 rounded-lg bg-popover shadow-md">…</div>
<div popover="manual" role="status" className="m-0 inset-auto bottom-4 right-4 z-60">…</div>

// OK
<div id="document-menu" popover="auto" role="menu" className="rounded-lg bg-popover shadow-md">…</div>
<div popover="manual" role="status" className="m-0 inset-auto bottom-4 right-4">…</div>
```

### 暗幕に個別の色を使わない

決まり：`LAYOUT-009`、検査：`lint:layout`

モーダルとドロワーの暗幕に、`bg-black/50` のような生の色を使わない。`overlay` を使う。

```tsx
// NG
<dialog className="backdrop:bg-black/50">…</dialog>

// OK
<dialog className="backdrop:bg-overlay/50">…</dialog>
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

決まり：`LAYOUT-021`、検査：`lint:layout`

`shadow-2xl` のような強い影を付けない。メニューとポップオーバーは `shadow-md`、ダイアログは `shadow-lg` にする。

```tsx
// NG
<dialog className="rounded-lg bg-popover shadow-2xl">…</dialog>

// OK
<dialog className="rounded-lg bg-popover shadow-lg">…</dialog>
```
