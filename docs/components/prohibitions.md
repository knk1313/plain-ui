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

決まり：`COMPONENTS-021`、検査：なし（lint の予定）

ダイアログ、タブ、メニューのフォーカスの管理とキーボードの操作のために、RadixやBase UIのようなヘッドレスのライブラリを入れない。配る部品の依存が増える。ネイティブの機能に、足りない分の自作を足す。

```tsx
// NG
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

// OK
<button type="button" popoverTarget="document-menu" aria-haspopup="menu">…</button>
<div id="document-menu" popover="auto" role="menu">…</div>
```
