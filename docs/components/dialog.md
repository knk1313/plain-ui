# ダイアログ

入力や編集には、フォームを持つダイアログを使う。確認のダイアログは、実行する前の確認に使う。確認のダイアログを開いた直後のフォーカスは、キャンセルのボタンに置く。

確認のダイアログは、作業を止めて応答を求めるので、役割を `alertdialog` にする。実行のボタンを押したら、処理が終わるまでダイアログを開いたままにし、実行のボタンを処理中（スピナーと「削除中」のような文言）にする。処理中は、キャンセル、Escキーでも閉じない。失敗したら、閉じずにダイアログの中に理由をバナー（`danger`）で出し、もう一度実行できるようにする。

実行のボタンの色は、取り消せない操作では `danger`、ゴミ箱への移動のようにあとから取り消せる操作では `primary` にする。色の選び忘れで、取り消せない操作が `primary` で出ないように、`ConfirmDialog` は色の既定の値を持たず、`confirmVariant` を必ず渡す形にする。取り消せる操作に確認のダイアログを出すのは、まとめて行う影響の大きい操作と、ほかの人に影響する操作だけにする（[interaction/before.md](../interaction/before.md) の「軽い操作に確認のダイアログを出さない」）。

入力や編集のダイアログには、右上に閉じるボタン（×）を置く。確認のダイアログには置かない。確認のダイアログでは、閉じる操作をキャンセルの1つにまとめ、閉じたのか取り消したのかを迷わせないためである。

## ダイアログの部品

入力や編集のダイアログは `Dialog` で、確認のダイアログは `ConfirmDialog` で置く。どちらも開閉の状態は使う側で持ち、`open` で開き、`onClose` で `open` を `false` にする。閉じた後は、部品が開いた要素へフォーカスを戻す。

`Dialog` は、右上の閉じるボタン（`CloseButton`）を内蔵する。使う側で閉じるボタンを置かない。閉じるボタンは、見た目では見出しの右に出るが、DOMでは中身の後ろに置く。開いた直後のフォーカスは、閉じるボタンではなく、中身の最初の入力欄やボタンに移る。

フォームを送信している間は、`Dialog` の `pending` を `true` にする。送信中は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。閉じるボタンは押せなくするが、`disabled` ではなく `aria-disabled` にし、フォーカスを外さない（`Button` の `pending` と同じ作り）。送信のボタンは `Button` の `pending` で処理中にし、中身のキャンセルのボタンは、確認のダイアログと同じく押せなくする（キャンセルは中身に置くので、使う側で `disabled` を渡す）。

| props | 値 | 決まり |
| --- | --- | --- |
| `open` | `true`、`false` | 開いているか |
| `onClose` | 関数 | Escキー、暗幕と右上の閉じるボタン（`Dialog` だけ）、中のボタンで閉じたとき、`ConfirmDialog` の実行が終わったときに呼ばれる。`open` を `false` にする |
| `title` | 文字列 | 見出し。ダイアログの名前（`aria-labelledby`）になる |
| `children`（`Dialog`） | フォームとボタンなど | 中身 |
| `pending`（`Dialog`） | `true`、`false` | 送信している間 `true` にする。Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。閉じるボタンは `aria-disabled` にして押しても何もせず、フォーカスは外さない。省いたときは `false` |
| `description`（`ConfirmDialog`） | 文字列 | 操作の結果。元に戻せないなら、そのことを書く |
| `confirmLabel`（`ConfirmDialog`） | 文字列 | 実行のボタンの文言（[writing.md](../writing.md) の「ボタンと確認」） |
| `onConfirm`（`ConfirmDialog`） | 関数 | 実行のボタンを押したときに呼ばれる。何も返さなければ、すぐに `onClose` を呼ぶ。Promiseを返すと、終わるまで開いたまま実行のボタンを処理中にし、解決したら `onClose` を呼ぶ。rejectしたら閉じずに、`Error` の `message` をダイアログの中に出す。`message` には、理由と次に取れる行動を書く（[writing.md](../writing.md) の「エラーと空の状態」）。`message` がないときは「実行できませんでした。時間をおいてもう一度実行してください。」を出す |
| `pendingLabel`（`ConfirmDialog`） | 文字列 | 処理中の実行のボタンの文言（例：`削除中`）。省いたときは `処理中`。ボタンの幅は、長いほうの文言に合わせて変えない |
| `confirmVariant`（`ConfirmDialog`） | `danger`、`primary` | 実行のボタンの色。必須で、既定の値はない。取り消せない操作は `danger`、あとから取り消せる操作は `primary` にする |

```tsx
// 送信している間は pending で閉じなくし、送信のボタンを処理中にする
<Dialog open={open} onClose={() => setOpen(false)} title="タイトルを変更する" pending={saving}>
  <form className="space-y-6" onSubmit={save}>
    <Field id="title" label="タイトル" required><Input /></Field>
    <div className="flex justify-end gap-2">
      <Button onClick={() => setOpen(false)} disabled={saving}>キャンセル</Button>
      <Button type="submit" variant="primary" pending={saving} pendingLabel="保存中">保存する</Button>
    </div>
  </form>
</Dialog>

<ConfirmDialog
  open={confirmOpen}
  onClose={() => setConfirmOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  pendingLabel="削除中"
  confirmVariant="danger"
  // Promiseを返すと、終わるまで開いたまま処理中にする。rejectした Error の message を中に出す
  onConfirm={() => deletePermanently(id)}
/>

<ConfirmDialog
  open={trashOpen}
  onClose={() => setTrashOpen(false)}
  title="3件のドキュメントをゴミ箱に移動しますか？"
  description="ゴミ箱のドキュメントは、30日後に完全に削除されます。それまではゴミ箱から元に戻せます。"
  confirmLabel="ゴミ箱に移動する"
  pendingLabel="移動中"
  confirmVariant="primary"
  onConfirm={() => moveToTrash(ids)}
/>
```

## ダイアログの作り方

ネイティブの `<dialog>` を、`showModal()` で開く。ドロワー（`Drawer`）も同じ作り方にし、下の「自作する」の仕組み（確認のダイアログだけのものを除く）を、ダイアログと共有する。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 手前の層（top layer）への表示、暗幕（`::backdrop`）、ダイアログの外を操作できなくすること、Escキーで閉じること、開いた直後のフォーカス（中の最初のフォーカスできる要素へ移す） |
| 自作する | 開閉の状態と `open` のpropsの同期（`close` イベントで閉じたことを受け取る）、閉じた後に開いたボタンへフォーカスを戻すこと。暗幕を押したときに閉じること（確認のダイアログでは閉じない）。開いている間、後ろのページのスクロールを止めること。確認のダイアログで、開いた直後のフォーカスをキャンセルのボタンへ移すこと（Reactは閉じた `<dialog>` の中に `autofocus` を書き出さないため、`autoFocus` では移らない）。確認のダイアログの `role="alertdialog"`。確認のダイアログの処理中とフォームのダイアログの送信中に、Escキー、暗幕、閉じるボタン（×）で閉じないこと（Escキーは `cancel` イベントを取り消し、続けて押されて閉じたときは開き直す。×は `aria-disabled` にしてフォーカスを保つ）。入力や編集のダイアログの右上の閉じるボタン（`CloseButton`）。DOMでは中身の後ろに置き、開いた直後のフォーカスがネイティブの動きのまま中身の最初の要素に移るようにする |
| 作らない | `div` に `role="dialog"` を付けたダイアログ、フォーカスを中に閉じ込める自作の仕組み、重なり順の `z-40` |

暗幕は、`backdrop:bg-overlay/50` のように `::backdrop` に `overlay` のトークンで塗る。手前の層に出て `z-index` が効かないため、`z-` のクラスは付けない（[レイアウト](../layout/surface.md)の「地色、重なり、影」）。

閉じ方は、ダイアログの種類で分ける。

| ダイアログ | Escキー | 取り消しのボタン | 閉じるボタン（×） | 暗幕を押す |
| --- | --- | --- | --- | --- |
| 確認のダイアログ | 閉じる | 閉じる | 置かない | 閉じない |
| 確認のダイアログ（実行の処理中） | 閉じない | 閉じない（押せない） | 置かない | 閉じない |
| それ以外のダイアログ（入力や編集のフォームなど） | 閉じる | 閉じる | 閉じる | 閉じる |
| それ以外のダイアログ（送信中） | 閉じない | 閉じない（押せない） | 閉じない（押せない） | 閉じない |
| ドロワー | 閉じる | 置かない | 閉じる | 閉じる |

Escキーで閉じるのは、WAI-ARIA Authoring Practices（APG）のDialog (Modal) Patternのキーボード操作に沿う。確認のダイアログで暗幕を押しても閉じないのは、APGのAlert Dialog Patternが、確認のダイアログを、作業を止めて応答を求めるものとしているためである。暗幕を押しただけで閉じると、実行するのかしないのかを選ばないまま、確認が消える。それ以外のダイアログは、APGが、ダイアログの外を操作しようとしたときに閉じる作り方も挙げているため、暗幕を押すと閉じる。

処理中と送信中に閉じないのは、閉じると、実行が済んだのか失敗したのかを伝える場所がなくなるためである。キャンセルも押せなくする。部品には始まった処理を止める手段がなく、押せても実行は止まらないためである。

開いている間は、後ろのページのスクロールを止める。APGは、モーダルのダイアログの後ろを操作できない（inert）ものとしているが、`showModal()` で開いても、ホイールやタッチでの後ろのページのスクロールは止まらない。後ろが動くと、閉じた後に、開く前に見ていた位置を見失う。

## 禁止事項

### 確認のダイアログで、実行のボタンにフォーカスを置かない

決まり：`COMPONENTS-016`、検査：`review`

取り消せない操作の確認のダイアログを開いた直後に、実行のボタンにフォーカスを置かない。Enterキーを押しただけで実行されてしまう。キャンセルのボタンに置く。

```tsx
// NG：開いた直後に、実行のボタンへフォーカスを移す
dialogRef.current?.showModal();
deleteButtonRef.current?.focus();

// OK：ConfirmDialog は、開いた直後のフォーカスをキャンセルのボタンに置く
<ConfirmDialog
  open={open}
  onClose={() => setOpen(false)}
  title="このドキュメントを完全に削除しますか？"
  description="完全に削除すると元に戻せません。"
  confirmLabel="完全に削除する"
  confirmVariant="danger"
  onConfirm={remove}
/>
```

### `div` でダイアログを作らない

決まり：`COMPONENTS-020`、検査：なし（lint の予定）

`div` に `role="dialog"` を付け、暗幕と重なり順を自分で組んだダイアログを作らない。ダイアログの外を操作できなくすることや、Escキーで閉じることを、すべて自作することになる。ネイティブの `<dialog>` を `showModal()` で開く。

```tsx
// NG
<div className="fixed inset-0 z-40 bg-overlay/50">
  <div role="dialog" aria-modal="true" className="rounded-lg bg-popover shadow-lg">…</div>
</div>

// OK
<dialog ref={dialogRef} className="rounded-lg bg-popover shadow-lg backdrop:bg-overlay/50">…</dialog>
// 開くときは dialogRef.current?.showModal()
```
