# 部品をまたぐ禁止事項

## 禁止事項

### ボタンとリンクを取り違えない

決まり：`COMPONENTS-001`、検査：`review`

ページの移動にボタンを、操作の実行にリンクを使わない。

```tsx
// NG
<button onClick={() => router.push("/trash")}>ゴミ箱</button>
<Button variant="primary" onClick={() => router.push("/documents/new")}>ドキュメントを作成する</Button>
<a href="#" onClick={share}>ドキュメントを共有する</a>

// OK
<a href="/trash">ゴミ箱</a>
<button onClick={share}>ドキュメントを共有する</button>

// OK：ボタンの見た目でページへ移動するときは、LinkButton で置く
<LinkButton href="/documents/new" variant="primary">ドキュメントを作成する</LinkButton>
```

### 取得の失敗を空の状態として見せない

決まり：`COMPONENTS-011`、検査：`review`

取得に失敗したときに、「まだドキュメントがありません。」のような空の状態を見せない。エラーの状態として、もう一度読み込む手段を示す。

```tsx
// NG
{error || documents.length === 0 ? <p>まだドキュメントがありません。</p> : <DocumentList />}

// OK
{error ? (
  <ErrorState onRetry={retry} />
) : documents.length === 0 ? (
  <EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={create} />
) : (
  <DocumentList />
)}
```

### フォーカスの管理のためにヘッドレスのライブラリを入れない

決まり：`COMPONENTS-021`、検査：`lint:deps`

ダイアログ、タブ、メニューのフォーカスの管理とキーボードの操作のために、RadixやBase UIのようなヘッドレスのライブラリを入れない。配る部品の依存が増える。ネイティブの機能に、足りない分の自作を足す。

```tsx
// NG
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

// OK
<button type="button" popoverTarget="document-menu" aria-haspopup="menu">…</button>
<div id="document-menu" popover="auto" role="menu">…</div>
```

### 部品の見た目を className で上書きしない

決まり：`COMPONENTS-130`、検査：`lint:markup`

部品の `className` に、色（文字、面、枠線、輪、影）、角の丸み、文字の大きさと太さ、不透明度のクラスを渡さない。部品の見た目は `variant` と `size` で選ぶ。`className` には、外側の配置（余白、幅、表示の出し分けなど）だけを渡す（[props.md](./props.md) の `className`）。上書きした色は、部品が持つ色とどちらが効くかがCSSの出力順で決まり、トークンやTailwindを変えたときに変わってしまう。合う見た目がないときは、部品に `variant` を足す。

```tsx
// NG
<Button variant="ghost" className="text-muted-foreground">名前</Button>
<Badge className="rounded-none bg-blue-50">下書き</Badge>

// OK
<Button variant="muted">名前</Button>
<Badge variant="inactive" className="ml-2">下書き</Badge>
```
