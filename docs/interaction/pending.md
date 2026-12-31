# 処理中

操作を受け付けたことを、押した場所の近くで示す。「保存中」のように進み具合を伝え、同じ操作をもう一度実行できないようにする。処理中も、入力した内容と、画面のスクロールの位置を保つ。フォームの送信中の示し方と、二重に送信しない決まりは、[form/submitting.md](../form/submitting.md) の「送信中と送信後」に書く。画面を閉じても続く処理の伝え方は、[background.md](./background.md) に書く。

## 禁止事項

### 受け付けたことを示さないままにしない

決まり：`INTERACTION-003`、検査：`review`

押した後に、何も変わらないままにしない。押した場所の近くで、処理中であることを示す。

```tsx
// NG
<Button onClick={save}>保存する</Button>

// OK
// pending の間は、スピナーと「保存中」を出し、押しても何もしない（components/props.md）
<Button onClick={save} pending={saving} pendingLabel="保存中">
  保存する
</Button>
```

### 処理中に入力内容や位置を失わない

決まり：`INTERACTION-004`、検査：`review`

処理中や処理の後に、入力した内容を消したり、画面を先頭に戻したりしない。

```tsx
// NG：保存のたびにフォームを作り直し、先頭に戻す
await save(values);
form.reset();
window.scrollTo(0, 0);

// OK：入力した内容と位置を保つ
await save(values);
```
