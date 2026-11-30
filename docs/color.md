# カラー

このドキュメントでは、色のトークンと、その使い方を決める。新しい色を作らず、まず表からトークンを選ぶ。

## 色の組み方

色は白黒とアクセント1色を基本とし、状態を示すときだけ状態の色を使う。

ライトモードとダークモードでは、同じトークン名を維持し、CSS変数の値だけを切り替える。ダークモードは、OSの設定に従って切り替わる。ルート要素に `data-theme="light"` または `data-theme="dark"` を付けると、OSの設定より優先される。

部品の実装では、下の表のTailwindクラスを使う。

## トークン

### ニュートラル

背景、面、文字、線に使う色。

#### 面

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `background` | ページ全体の背景 | `bg-background` |
| `card` | カード、パネルの面 | `bg-card` |
| `popover` | ポップオーバー、ドロップダウン、ダイアログの面 | `bg-popover` |
| `muted` | 控えめな面 | `bg-muted` |
| `primary` | 主要な操作 | `bg-primary` |
| `secondary` | 副次的な操作、控えめな強調 | `bg-secondary` |
| `accent` | 選択中の項目の背景 | `bg-accent` |

#### 文字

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

`primary-foreground` と `primary-icon` は、ライトモードとダークモードの両方で白にする。`secondary-foreground` と `secondary-icon` は、ライトモードでは `primary` の面と同じ色、ダークモードでは `foreground` と同じ色にする。

> [!IMPORTANT]
> 背景と文字は組で使う。`bg-card` の上には `text-card-foreground`、`bg-danger-surface` の上には `text-danger-surface-foreground` のように、面と同じ名前の `-foreground` を選ぶ。`bg-*-solid` の上のアイコンには `text-primary-icon` を使う。`bg-*-solid` の上には文字を置かない。`text-white` などの生の色で済ませない。

#### 線

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `border` | 枠線や区切り線 | `border-border` |
| `input` | フォームの入力欄の枠線 | `border-input` |
| `ring` | フォーカスリング | `ring-ring` |

`border` のクラスだけを書いた枠線も、`border` のトークンの色になる。`tokens.css` が、枠線の既定の色を `border` にしている。

#### 暗幕

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `overlay` | モーダル、ドロワーの後ろの暗幕 | `bg-overlay/50` |

`overlay` は、`bg-overlay/50` のように不透明度を付けて使う。

### 操作と状態

操作できることや、成功やエラーなどの状態を示す色。意味ごとに6つのくくりに分け、くくりごとに同じ6つのトークンを持つ。

| くくり | 意味 |
| --- | --- |
| `interactive` | リンク、クリックできるもの |
| `danger` | 破壊的な操作、エラー |
| `success` | 成功、完了、確定 |
| `warning` | 注意、確認が必要なこと |
| `info` | 情報、区分のラベル |
| `inactive` | 非アクティブ、期限切れ、目的にまだ届いていない状態（下書き） |

くくりの名前そのものはトークンではない。部品では、くくりの名前に次の接尾辞を付けたトークンを使う。

| 接尾辞 | 用途 | Tailwindクラスの例 |
| --- | --- | --- |
| `-text` | `background`、`card`、`popover`、`muted`、`secondary` の上に置く文字 | `text-danger-text` |
| `-surface` | 薄く塗った面 | `bg-danger-surface` |
| `-surface-foreground` | `-surface` の上の文字 | `text-danger-surface-foreground` |
| `-surface-icon` | `-surface` の上のアイコン | `text-danger-surface-icon` |
| `-solid` | 濃く塗った面。アイコンの背景、ステータスドットに使う | `bg-danger-solid` |
| `-icon` | `background`、`card`、`popover`、`muted`、`secondary` の上に置くアイコン | `text-danger-icon` |

1つのくくりだけが持つトークンは、次の表に書く。

| トークン | 用途 | Tailwindクラス |
| --- | --- | --- |
| `interactive-visited` | 訪問済みのリンクの文字 | `visited:text-interactive-visited` |

## コントラスト

値はWCAG 2.2のAAを満たすように決める。

| 組 | 必要な比 |
| --- | --- |
| 文字と、その下の面 | 4.5:1以上 |
| `primary-icon` と、`primary`、`*-solid` | 3:1以上 |
| `icon`、`accent-icon`、`*-icon`、`input`、`ring` と、隣の面 | 3:1以上 |

大きな文字（24px以上、または太字で18.67px以上）は、3:1以上でよい。

無効（`disabled`）の部品、飾りだけの文字、ロゴは、比の対象から外す。

文字の色を指定するときは、その文字が置かれる面の色も、自分か親の要素で必ず指定する。ブラウザの既定の背景に頼らない。

色だけで情報を区別しない。特に赤と緑は見分けにくい人が多いため、状態には記号や文言を添える。

### グラフ、チャート

線、棒、面などのグラフの要素は、背景に対して3:1以上にする。隣り合う系列どうしは、色の差の代わりに隙間や境界の線で区切ってよい。

目盛りの線が3:1に届かないときは、値を読み取れるように、4.5:1以上の文字のラベルを要素のすぐ近くに置く。

系列を色だけで区別しない。直接のラベル、線の種類、マーカーの形のどれかを添える。

グラフが伝える要点を、1〜2文の説明でも示す。細かい値まで伝える必要があるときは、表を添える。

## 禁止事項

### 生のカラーパレットを使わない

決まり：`COLOR-001`、検査：`lint`

`blue-500` や `gray-200` のような、Tailwindの生カラーパレットを直接使わない。実装では、`pnpm lint:colors` で検出する（準備中）。

```tsx
// NG
<p className="text-gray-500">12件のファイル</p>

// OK
<p className="text-muted-foreground">12件のファイル</p>
```

### クラス名を組み立てない

決まり：`COLOR-002`、検査：`lint`

クラス名を、テンプレートリテラルや文字列の連結で組み立てない。Tailwindが検出できず、エラーや警告のないまま色が付かなくなる。

```tsx
// NG
<div className={`bg-${variant}-solid`} />

// OK
const SOLID = { danger: "bg-danger-solid", success: "bg-success-solid" } as const;
<div className={SOLID[variant]} />
```

### 本文の中のリンクを色だけで区別しない

決まり：`COLOR-003`、検査：`review`

本文の中のリンクには、常に下線を付け、訪問済み（`visited:`）の色も付ける。ナビゲーション、ボタンの形のリンク、カード全体のリンク、アプリの画面の一覧のリンクには、訪問済みの色を付けない。形と位置で押せると分かるなら、下線も付けない。

```tsx
// NG
<a className="text-interactive-text">共有の設定について</a>

// OK：本文の中のリンクに下線を付ける
<a className="text-interactive-text underline visited:text-interactive-visited">共有の設定について</a>

// OK：ナビゲーションに下線、訪問済みの色を付けない
<nav><a className="text-foreground">設定</a></nav>
```

### 状態色をコンポーネントに直書きしない

決まり：`COLOR-004`、検査：`review`

ステータス、ロール、増減のような意味のある状態色を、コンポーネントの中に直書きしない。`constants/`（またはプロジェクトで同じ役割の場所）の色マップを、唯一の参照元にする。Plain UIの部品では、色マップの値を `variant` の名前（状態の色のくくり）にする。`className` は外側の配置だけに使うので、色を渡さない。

```tsx
// NG：クラス文字列で直書きする
<Badge className={status === "failed" ? "bg-danger-surface text-danger-surface-foreground" : "bg-success-surface text-success-surface-foreground"} />

// NG：画面ごとに variant を決める
<Badge variant={status === "failed" ? "danger" : "success"} />

// OK：constants/status.ts
export const STATUS_VARIANT = {
  failed: "danger",
  uploaded: "success",
} as const satisfies Record<Status, StatusVariant>;

// OK：コンポーネント
<Badge variant={STATUS_VARIANT[status]} />
```

### 前景色を一律に白にしない

決まり：`COLOR-005`、検査：`review`

色の付いた面の上の文字とアイコンを、まとめて白にしない。面ごとに組になる `-foreground` を選ぶ。白を使うのは、`primary` の上の文字とアイコン、`bg-*-solid` の上のアイコンだけにする。

```tsx
// NG
<span className="bg-warning-surface text-primary-foreground">容量が残りわずか</span>

// OK
<span className="bg-warning-surface text-warning-surface-foreground">容量が残りわずか</span>
```

### 同じ色を別の意味に流用しない

決まり：`COLOR-006`、検査：`review`

リンクと情報のラベル、お気に入りとエラーのように、意味の違うものに同じくくりの色を使わない。意味に合うくくりがなければ、ニュートラルの色で描くか、くくりを足す。

```tsx
// NG：ファイルの種類のラベルにリンクの色を使う
<span className="text-interactive-text">PDF</span>
// NG：お気に入りにエラーの色を使う
<StarIcon className="text-danger-icon" />

// OK
<span className="text-info-text">PDF</span>
<StarIcon className="text-icon" />
```

### `-solid` をボタンの背景に使わない

決まり：`COLOR-007`、検査：`review`

`-solid` は、アイコンの背景やステータスドットに使い、ボタンには使わない。主要なボタンには `primary` を使う。削除のような破壊的な操作のボタンは、画面に置くときも確認ダイアログの中でも、`secondary` の面に `-text` の文字で描く。

```tsx
// NG
<button className="bg-success-solid text-primary-foreground">保存する</button>
<button className="bg-danger-surface text-danger-surface-foreground">削除する</button>
<button className="bg-danger-solid text-primary-foreground">完全に削除する</button>

// OK
<button className="bg-primary text-primary-foreground">保存する</button>
<span className="inline-flex items-center gap-2">
  <span className="size-2 rounded-full bg-success-solid" />
  アップロード済み
</span>

// OK：削除のボタン（画面に置くときも、確認ダイアログの中でも）
<button className="bg-secondary text-danger-text">削除する</button>
```

### `dark:` のクラスを書かない

決まり：`COLOR-008`、検査：`lint`

部品に `dark:bg-gray-800` のような `dark:` のクラスを書かない。トークンは、モードに合わせて自動で切り替わる。部品にはトークンのクラスだけを書く。`dark:` を書くと、色を2か所で管理することになり、ずれる。

```tsx
// NG
<div className="bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100">…</div>

// OK
<div className="bg-card text-card-foreground">…</div>
```

### グラデーションを使わない

決まり：`COLOR-009`、検査：`lint`

背景と文字のどちらにも、グラデーションを使わない。単色のトークンで塗る。

```tsx
// NG
<section className="bg-gradient-to-r from-purple-500 to-blue-500">…</section>
<h1 className="bg-gradient-to-r from-purple-500 to-blue-500 bg-clip-text text-transparent">最近のドキュメント</h1>

// OK
<section className="bg-muted">…</section>
<h1 className="text-foreground">最近のドキュメント</h1>
```

### 不透明度で文字を薄くしない

決まり：`COLOR-010`、検査：`lint`

`text-foreground/60` のように、不透明度で薄い文字を作らない。下の面によって比が変わり、コントラストを保証できない。補助的な文字には `text-muted-foreground` を使う。

```tsx
// NG
<p className="text-foreground/60">最終更新：2026年11月24日</p>

// OK
<p className="text-xs text-muted-foreground">最終更新：2026年11月24日</p>
```

### すりガラス風の半透明の面を使わない

決まり：`COLOR-011`、検査：`lint`

`bg-white/10 backdrop-blur` のような、下が透けて見える面を使わない。下にあるものによって、上の文字の読みやすさが変わる。面には `bg-card` や `bg-popover` を使う。

```tsx
// NG
<div className="bg-white/10 backdrop-blur-md">…</div>

// OK
<div className="bg-popover text-popover-foreground">…</div>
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

### 状態を色だけで示さない

決まり：`COLOR-013`、検査：`review`

バッジや状態の表示を、色だけで示さない。文言か記号でも伝える。

```tsx
// NG
<span className="size-2 rounded-full bg-success-solid" />

// OK
<span className="inline-flex items-center gap-2">
  <span className="size-2 rounded-full bg-success-solid" />
  アップロード済み
</span>
```
