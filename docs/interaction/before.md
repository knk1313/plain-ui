# 操作の前

取り消せない操作は、実行する前に、対象と影響を伝える。あとから取り消せる軽い操作は、その場で実行し、必要なら「元に戻す」を用意する。

## 禁止事項

### 軽い操作に確認のダイアログを出さない

決まり：`INTERACTION-001`、検査：`review`

あとから取り消せる軽い操作に、確認のダイアログを出さない。その場で実行し、「元に戻す」を用意する。

```tsx
// NG
<Button onClick={() => confirm("ゴミ箱に移動しますか？") && moveToTrash(id)}>ゴミ箱に移動する</Button>

// OK
<Button onClick={() => { moveToTrash(id); toast("ゴミ箱に移動しました。", { action: { label: "元に戻す", onClick: () => restore(id) } }); }}>
  ゴミ箱に移動する
</Button>
```

あとから取り消せる操作に確認のダイアログを出すのは、次の2つだけにする。実行のボタンは `primary` にする（[components/dialog.md](../components/dialog.md) の「ダイアログ」）。

- **まとめて行う影響の大きい操作**：3件をゴミ箱に移動する、のように、選んだ何件もの対象に一度に行う操作。全件を選んだことに気づかないまま実行すると、元に戻す手間が大きい
- **ほかの人に影響する操作**：共有をやめる、のように、自分が元に戻すまでの間に、ほかの人の作業が止まる操作

1件の対象に行い、自分にしか影響しない取り消せる操作には、確認を出さない。

```tsx
// OK：まとめて行う影響の大きい操作。タイトルに件数を書く（list/toolbar.md の「複数選択とまとめての操作」）
<ConfirmDialog
  open={trashOpen}
  onClose={() => setTrashOpen(false)}
  title="3件のドキュメントをゴミ箱に移動しますか？"
  description="ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。"
  confirmLabel="ゴミ箱に移動する"
  confirmVariant="primary"
  onConfirm={() => moveToTrash(selectedIds)}
/>
```

### 取り消せない操作を確認なしで実行しない

決まり：`INTERACTION-002`、検査：`review`

完全な削除のような取り消せない操作を、確認なしで実行しない。実行する前に、対象と影響を伝える。

```tsx
// NG
<Button onClick={() => deletePermanently(id)}>完全に削除する</Button>

// OK
<Button onClick={() => setConfirmOpen(true)}>完全に削除する</Button>
<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  confirmVariant="danger"
  onConfirm={() => deletePermanently(id)}
/>
```
