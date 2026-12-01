# ボタン

## 禁止事項

### `div` をボタンにしない

決まり：`COMPONENTS-002`、検査：`lint:markup`

`div` や `span` に `onClick` を付けて、ボタンの代わりにしない。キーボードで押せず、読み上げでもボタンと伝わらない。共通のボタンのコンポーネントを使う。

```tsx
// NG
<div className="rounded-md bg-primary px-4 py-2" onClick={save}>保存する</div>

// OK
<Button onClick={save}>保存する</Button>
```

### 主要なボタンを2つ以上置かない

決まり：`COMPONENTS-003`、検査：`review`

1つの画面やダイアログに、`bg-primary` のボタンを2つ以上置かない。最も重要な操作の1つだけにする。

```tsx
// NG
<Button variant="primary">保存する</Button>
<Button variant="primary">ドキュメントを共有する</Button>

// OK
<Button variant="primary">保存する</Button>
<Button variant="secondary">ドキュメントを共有する</Button>
```

### すべてのボタンにアイコンを付けない

決まり：`COMPONENTS-006`、検査：`review`

飾りのために、すべてのボタンや見出しにアイコンを付けない。アイコンは、文字だけでは見つけにくい操作に付ける。

```tsx
// NG
<Button><SparklesIcon />保存する</Button>
<Button><RocketIcon />ドキュメントを共有する</Button>

// OK
<Button>保存する</Button>
<Button><ShareIcon />ドキュメントを共有する</Button>
```
