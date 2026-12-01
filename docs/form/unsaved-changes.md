# 保存していない変更

保存していない変更があるまま画面を離れようとしたときは、離れる前に確認する。入力した内容を、うっかり失わないようにする。

保存していない変更とは、今の値が、開いたとき（最後に保存したとき）の値と違うことをいう。入力欄に触れたかどうかでは決めない。入力して元の値に戻したときは、変更がないものとして扱い、確認しない。

確かめ方は、離れ方で分ける。どれも、部品とフックに `dirty`（保存していない変更があるか）を渡すだけで出る。使う側で確認のダイアログや `beforeunload` を組まない。

| 離れ方 | 確認の仕方 | 使うもの |
| --- | --- | --- |
| 編集のダイアログを閉じる（Escキー、暗幕、閉じるボタン（×）、キャンセル） | 確認のダイアログ（`ConfirmDialog`）を、編集のダイアログの上に重ねる | `Dialog` の `dirty`（[ダイアログ](../components/dialog.md)） |
| 設定モーダルを閉じる（Escキー、暗幕、閉じるボタン（×）） | 確認のダイアログ（`ConfirmDialog`）を、設定モーダルの上に重ねる | `SettingsModal` の `dirty`（[設定モーダル](../components/settings-modal.md)） |
| アプリの中の移動（ナビゲーションのリンク、パンくずリスト、戻り先のリンク） | 確認のダイアログ（`ConfirmDialog`） | `useUnsavedChanges` の `confirmLeave` |
| タブやウィンドウを閉じる、再読み込みする、アプリの外へ移る | ブラウザの確認（`beforeunload`） | `useUnsavedChanges` |

確認のダイアログは、次の文言にする（[writing/label-and-button.md](../writing/label-and-button.md#ボタンと確認) の「ボタンと確認」）。本文は、離れ方に合わせて動詞だけを変える。文言は部品とフックが持つので、使う側では書かない。開いた直後のフォーカスは、`ConfirmDialog` がキャンセルのボタンに置く。キャンセルを押したら、閉じるのや移動をやめ、フォームに留まる。

| 位置 | 文言 |
| --- | --- |
| タイトル | `保存していない変更を破棄しますか？` |
| 本文（アプリの中の移動） | `移動すると、入力した内容は元に戻せません。` |
| 本文（編集のダイアログを閉じる） | `閉じると、入力した内容は元に戻せません。` |
| ボタン | `キャンセル`、`変更を破棄する`（`danger`） |

ブラウザの確認は、文言を変えられない。`beforeunload` の処理は、保存していない変更がある間だけ登録し、保存したら外す。いつも登録していると、変更がなくても確認が出る。また、登録している間は、ブラウザが戻るときの表示の保存（back/forward cache）を使えないことがある。

## 画面を離れるときの確認のフック

`useUnsavedChanges(dirty)` は、`dirty` が `true` の間だけ `beforeunload` を登録し、`false` になったときと画面を閉じたときに外す。返す `confirmLeave` と `confirmDialog` で、アプリの中の移動の確認を出す。フックは `@knk1313/plain-ui/components` から読み込む。

| 返すもの | 値 | 決まり |
| --- | --- | --- |
| `confirmLeave` | `(leave, stay?) => void` | アプリの中で移る前に呼ぶ。変更がなければ、すぐに `leave` を呼ぶ。変更があれば確認のダイアログを開き、「変更を破棄する」で `leave` を、キャンセルかEscキーで `stay` を呼ぶ。描くたびに作り直さないので、effect の依存に入れてよい |
| `confirmDialog` | 要素 | 確認のダイアログ。フォームの画面のどこかに置く |

アプリの中の移動の止め方と移り方は、ルーターによって違う。フックはルーターを読み込まず、つなぎは使う側が `leave` と `stay` に書く。リンクの `onClick` で止めるときは、既定の移動を止めてから `confirmLeave` を呼ぶ。ルーターの移動を止める仕組み（React Routerの `useBlocker` など）を使うときは、止めた移動を `leave` で進め、`stay` で取り消す。`stay` を渡し忘れると、止めた移動が残り、次の移動ができなくなる。

確認で「変更を破棄する」を選んだ後は、`leave` の中でページごと移っても（`location.assign` など）、ブラウザの確認を重ねて出さない。

```tsx
const { confirmLeave, confirmDialog } = useUnsavedChanges(dirty);

// リンクで移るとき
<a
  href="/documents"
  onClick={event => {
    event.preventDefault();
    confirmLeave(() => navigate("/documents"));
  }}
>
  ドキュメントの一覧に戻る
</a>
{confirmDialog}

// ルーターの移動を止める仕組みとつなぐとき（React Routerの useBlocker の例）
// 移動が止まったときに1回だけ確認を開く（blocker は描くたびに作り直されるので、依存には state を入れる）
const blocker = useBlocker(dirty);
useEffect(() => {
  if (blocker.state === "blocked") confirmLeave(blocker.proceed, blocker.reset);
}, [blocker.state]);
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

// OK：保存していない変更がある間だけ登録する（useUnsavedChanges がこの形で登録する）
useUnsavedChanges(dirty);
```

### 保存していない変更を、確認なしで捨てない

決まり：`FORM-008`、検査：`review`

保存していない変更があるまま、アプリの中のリンクで別の画面へ移るときや、編集のダイアログを閉じるときに、確認なしで移ったり閉じたりしない。入力した内容が、何も言われずに消える。確認のダイアログで、変更を破棄するかを選ばせる。

```tsx
// NG：押すとすぐに移り、入力が消える
<a href="/documents">ドキュメントの一覧に戻る</a>

// OK：変更があれば、移る前に確認する
const { confirmLeave, confirmDialog } = useUnsavedChanges(dirty);

<a
  href="/documents"
  onClick={event => {
    event.preventDefault();
    confirmLeave(() => navigate("/documents"));
  }}
>
  ドキュメントの一覧に戻る
</a>
{confirmDialog}
```

### `beforeunload` を画面ごとに書かない

決まり：`FORM-013`、検査：`review`

画面を離れるときのブラウザの確認を、画面ごとに `useEffect` と `beforeunload` で書かない。画面ごとに登録の条件と外し方がずれ、変更がないのに確認が出たり（`FORM-007`）、確認のダイアログで破棄を選んだ後にブラウザの確認が重ねて出たりする。`useUnsavedChanges(dirty)` を使う。

```tsx
// NG：画面ごとに登録する
useEffect(() => {
  if (!dirty) return;
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  window.addEventListener("beforeunload", onBeforeUnload);
  return () => window.removeEventListener("beforeunload", onBeforeUnload);
}, [dirty]);

// OK
const { confirmLeave, confirmDialog } = useUnsavedChanges(dirty);
```

### アプリの中の移動の確認に、`window.confirm` を使わない

決まり：`FORM-014`、検査：`lint:markup`

保存していない変更があるまま移るときの確認を、`window.confirm` で出さない。文言とボタンを決まりどおりにできず、ボタンが「OK」になって、押すと何が起きるかが分からない（[writing/label-and-button.md](../writing/label-and-button.md#ボタンと確認) の「ボタンと確認」）。見た目もほかの確認のダイアログとそろわない。`confirmLeave` で確認のダイアログを出す。

```tsx
// NG：ブラウザの確認のダイアログで、ボタンが「OK」と「キャンセル」になる
onClick={event => {
  if (dirty && !window.confirm("保存していない変更を破棄しますか？")) event.preventDefault();
}}

// OK
onClick={event => {
  event.preventDefault();
  confirmLeave(() => navigate("/documents"));
}}
```
