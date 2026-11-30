# 保存していない変更

保存していない変更があるまま画面を離れようとしたときは、離れる前に確認する。入力した内容を、うっかり失わないようにする。

保存していない変更とは、今の値が、開いたとき（最後に保存したとき）の値と違うことをいう。入力欄に触れたかどうかでは決めない。入力して元の値に戻したときは、変更がないものとして扱い、確認しない。

確かめ方は、離れ方で分ける。

| 離れ方 | 確認の仕方 |
| --- | --- |
| アプリの中の移動（ナビゲーションのリンク、パンくずリスト、戻り先のリンク） | 確認のダイアログ（`ConfirmDialog`） |
| タブやウィンドウを閉じる、再読み込みする、アプリの外へ移る | ブラウザの確認（`beforeunload`） |

確認のダイアログは、次の文言にする（[writing.md](../writing.md) の「ボタンと確認」）。開いた直後のフォーカスは、`ConfirmDialog` がキャンセルのボタンに置く。キャンセルを押したら、移動をやめ、フォームに留まる。

| 位置 | 文言 |
| --- | --- |
| タイトル | `保存していない変更を破棄しますか？` |
| 本文 | `移動すると、入力した内容は元に戻せません。` |
| ボタン | `キャンセル`、`変更を破棄する` |

ブラウザの確認は、文言を変えられない。`beforeunload` の処理は、保存していない変更がある間だけ登録し、保存したら外す。いつも登録していると、変更がなくても確認が出る。また、登録している間は、ブラウザが戻るときの表示の保存（back/forward cache）を使えないことがある。

```tsx
useEffect(() => {
  if (!dirty) return;
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, [dirty]);
```

変更がないときと、保存した後は、確認しない。確認するたびに、利用者は手を止めて選ぶことになり、慣れると読まずに押すようになる（[interaction/before.md](../interaction/before.md) の「軽い操作に確認のダイアログを出さない」）。

## 禁止事項

### 変更がないのに、離れるときに確認しない

決まり：`FORM-007`、検査：`review`

保存していない変更がないのに、画面を離れるときに確認しない。`beforeunload` をいつも登録しない。変更がなくても確認が出て、利用者は読まずに押すようになる。保存していない変更がある間だけ確認する。

```tsx
// NG：フォームを開いている間、いつも確認が出る
useEffect(() => {
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, []);

// OK：保存していない変更がある間だけ登録する
useEffect(() => {
  if (!dirty) return;
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, [dirty]);
```

### 保存していない変更を、確認なしで捨てない

決まり：`FORM-008`、検査：`review`

保存していない変更があるまま、アプリの中のリンクで別の画面へ移るときに、確認なしで移らない。入力した内容が、何も言われずに消える。確認のダイアログで、変更を破棄するかを選ばせる。

```tsx
// NG：押すとすぐに移り、入力が消える
<a href="/documents">ドキュメントの一覧に戻る</a>

// OK：変更があれば、移る前に確認する
<a
  href="/documents"
  onClick={event => {
    if (!dirty) return;
    event.preventDefault();
    setLeaveTo("/documents");
  }}
>
  ドキュメントの一覧に戻る
</a>
<ConfirmDialog
  open={leaveTo !== null}
  onClose={() => setLeaveTo(null)}
  title="保存していない変更を破棄しますか？"
  description="移動すると、入力した内容は元に戻せません。"
  confirmLabel="変更を破棄する"
  confirmVariant="danger"
  onConfirm={() => navigate(leaveTo)}
/>
```
