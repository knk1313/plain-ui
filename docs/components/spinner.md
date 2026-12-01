# スピナー

ボタンや一部の領域で、処理が進行中であることを示す。処理中のボタンでは、`Button` の `pending` が、文言と一緒にスピナーを出す。

```tsx
// 処理中のボタンは、Button の pending で出す。スピナーを手で入れない
<Button pending pendingLabel="保存中">保存する</Button>
```
