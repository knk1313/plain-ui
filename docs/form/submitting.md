# 送信中と送信後

送信中は、送信のボタンを押せなくし、ボタンの中にスピナーと「保存中」のような文言を出す（[components/spinner.md](../components/spinner.md) の「スピナー」）。ボタンの中の文言が、押せない理由になる（[interaction/states.md](../interaction/states.md) の「状態の見た目」）。二重に送信しないように、Enterキーでの送信も含め、送信の処理の側でも、送信中は2回目を受け付けない。

送信の結果は、次のように伝える。

| 結果 | 伝え方 | 入力 |
| --- | --- | --- |
| 成功 | トーストで「週次の定例の議事録を共有しました。」のように伝える（[writing/error-and-empty.md](../writing/error-and-empty.md#結果の通知をあいまいにしない) の「結果の通知をあいまいにしない」） | 保存した値を、保存していない変更の基準にする |
| 入力のエラー | 入力欄の下とエラーのまとめで伝える（[送信したときのエラー](./submit-errors.md#送信したときのエラー)） | 消さない |
| それ以外の失敗（通信、サーバー） | フォームの上に `Banner` の `danger` で、もう一度試せるかを書く | 消さない |

成功したときも、結果は操作した場所で見せる。編集のダイアログなら閉じて、更新された内容を見せ、トーストで短く補う（[interaction/result.md](../interaction/result.md) の「結果を別の場所でだけ伝えない」）。

失敗のバナーは、もう一度送信するまで残す。対応が必要な失敗をトーストにしない（[components/toast.md](../components/toast.md) の「対応が必要な通知をトーストで消さない」）。失敗しても、入力した内容を消さない（[interaction/result.md](../interaction/result.md) の「失敗したときに入力内容を消さない」）。

```tsx
const submit = async (event: FormEvent) => {
  event.preventDefault();
  // Enterキーでの送信も含め、送信中は2回目を受け付けない
  if (submitting) return;
  // 確かめて、エラーがあれば最初のエラーの入力欄へフォーカスを移して止める（送信したときのエラー）
  setSubmitting(true);
  setFailed(false);
  try {
    await share(values);
    toast(`${title}を共有しました。`);
  } catch {
    setFailed(true);
  } finally {
    setSubmitting(false);
  }
};

<form noValidate onSubmit={submit} className="space-y-6">
  {failed && <Banner variant="danger">共有できませんでした。時間をおいてもう一度共有してください。</Banner>}
  …
  <Button type="submit" variant="primary" pending={submitting} pendingLabel="共有中">
    ドキュメントを共有する
  </Button>
</form>
```

## 禁止事項

### 送信中に、2回目の送信を受け付けない

決まり：`FORM-011`、検査：`review`

送信中に、もう一度の送信を受け付けない。同じ内容が2回保存されたり、2通の招待が送られたりする。ボタンを押せなくし、Enterキーでの送信に備えて、送信の処理の側でも止める。

```tsx
// NG：送信中も押せて、処理の側でも止めない
const submit = async () => {
  await share(values);
};
<Button type="submit">ドキュメントを共有する</Button>

// OK
const submit = async () => {
  if (submitting) return;
  setSubmitting(true);
  try {
    await share(values);
  } finally {
    setSubmitting(false);
  }
};
<Button type="submit" variant="primary" pending={submitting} pendingLabel="共有中">
  ドキュメントを共有する
</Button>
```
