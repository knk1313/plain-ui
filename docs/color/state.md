# 操作と状態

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

## 禁止事項

### 本文の中のリンクを色だけで区別しない

決まり：`COLOR-003`、検査：`review`

本文の中のリンクには、常に下線を付け、訪問済み（`visited:`）の色も付ける。ナビゲーション、ボタンの形のリンク、カード全体のリンク、アプリの画面の一覧のリンクには、訪問済みの色を付けない。形と位置で押せると分かるなら、下線も付けない。

```tsx
// NG
<a className="text-interactive-text">共有の設定について</a>

// OK：本文の中のリンクは TextLink で置く。下線と訪問済みの色を部品が付ける
<TextLink href="/help/share">共有の設定について</TextLink>

// OK：ナビゲーションに下線、訪問済みの色を付けない
<nav><NavLink href="/settings">設定</NavLink></nav>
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
<button className="bg-danger-surface text-danger-surface-foreground">ゴミ箱に移動する</button>
<button className="bg-danger-solid text-primary-foreground">完全に削除する</button>

// OK
<button className="bg-primary text-primary-foreground">保存する</button>
<span className="inline-flex items-center gap-2">
  <span className="size-2 rounded-full bg-success-solid" />
  アップロード済み
</span>

// OK：ゴミ箱に移動するボタン（画面に置くときも、確認ダイアログの中でも）
<button className="bg-secondary text-danger-text">ゴミ箱に移動する</button>
```
