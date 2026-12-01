# ニュートラル

背景、面、文字、線に使う色。

## 面

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `background` | ページ全体の背景 | `bg-background` |
| `card` | カード、パネルの面 | `bg-card` |
| `popover` | ポップオーバー、ドロップダウン、ダイアログの面 | `bg-popover` |
| `muted` | 控えめな面 | `bg-muted` |
| `primary` | 主要な操作 | `bg-primary` |
| `secondary` | 副次的な操作、控えめな強調 | `bg-secondary` |
| `accent` | 選択中の項目の背景 | `bg-accent` |

## 文字

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `foreground` | `background` の上の文字。本文、主要な文字 | `text-foreground` |
| `card-foreground` | `card` の上の文字 | `text-card-foreground` |
| `popover-foreground` | `popover` の上の文字 | `text-popover-foreground` |
| `muted-foreground` | `muted` の上の文字。補助的な文字、ラベル | `text-muted-foreground` |
| `primary-foreground` | `primary` の上の文字 | `text-primary-foreground` |
| `secondary-foreground` | `secondary` の上の文字 | `text-secondary-foreground` |
| `accent-foreground` | `accent` の上の文字 | `text-accent-foreground` |
| `icon` | `background`、`card`、`popover`、`muted` の上のアイコン | `text-icon` |
| `primary-icon` | `primary` と `bg-*-solid` の上のアイコン | `text-primary-icon` |
| `secondary-icon` | `secondary` の上のアイコン | `text-secondary-icon` |
| `accent-icon` | `accent` の上のアイコン | `text-accent-icon` |

`primary-foreground` と `primary-icon` は、ライトモードとダークモードの両方で白にする。`secondary-foreground` と `secondary-icon` は、ライトモードでは白黒（`mono`）の `primary` の面と同じ色、ダークモードでは `foreground` と同じ色にする。アクセントの色を選んでも、白黒のまま変わらない。

> [!IMPORTANT]
> 背景と文字は組で使う。`bg-card` の上には `text-card-foreground`、`bg-danger-surface` の上には `text-danger-surface-foreground` のように、面と同じ名前の `-foreground` を選ぶ。`bg-*-solid` の上のアイコンには `text-primary-icon` を使う。`bg-*-solid` の上には文字を置かない。`text-white` などの生の色で済ませない。

## 線

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `border` | 枠線や区切り線 | `border-border` |
| `input` | フォームの入力欄の枠線 | `border-input` |
| `ring` | フォーカスリング | `ring-ring` |

`border` のクラスだけを書いた枠線も、`border` のトークンの色になる。`tokens.css` が、枠線の既定の色を `border` にしている。

## 暗幕

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `overlay` | モーダル、ドロワーの後ろの暗幕 | `bg-overlay/50` |

`overlay` は、`bg-overlay/50` のように不透明度を付けて使う。

## 禁止事項

### グラデーションを使わない

決まり：`COLOR-009`、検査：`lint:colors`

背景と文字のどちらにも、グラデーションを使わない。単色のトークンで塗る。

例外は、値のない `Progress` の棒だけである。済んだ量の色を端の消えたぼかしで描き、明滅させて、量がまだ分からないことを示す（[components/progress.md](../components/progress.md)）。例外のコードには、`lint-ignore COLOR-009` に理由を書く。

```tsx
// NG
<section className="bg-gradient-to-r from-purple-500 to-blue-500">…</section>
<h1 className="bg-gradient-to-r from-purple-500 to-blue-500 bg-clip-text text-transparent">最近のドキュメント</h1>

// OK
<section className="bg-muted">…</section>
<h1 className="text-foreground">最近のドキュメント</h1>
```

### カードの端に色の帯を付けない

決まり：`COLOR-012`、検査：`review`

カードの左端に `border-l-4` などで色の帯を付けない。意味のない装飾になり、何の状態か分からない。状態を示すなら、`-surface` の面と、記号や文言で示す。

```tsx
// NG
<div className="border-l-4 border-blue-500 bg-card">…</div>

// OK：状態を示すとき
<div className="bg-info-surface text-info-surface-foreground">…</div>
```
