# エラーを消す時機

一度エラーが出た入力欄だけは、入力中にも確かめ直す。直ったら、入力欄から離れるのを待たずに、すぐにエラーを消す。まだ直っていなければ、今の値に合うエラーを出す。

エラーの出ている入力欄では、入力する人はエラーを直そうとしている。入力中に確かめ直すと、直せたことがその場で分かる。離れるまでエラーを残すと、直したのに直っていないように見える。

## 禁止事項

### 直ったエラーを、離れるまで残さない

決まり：`FORM-002`、検査：`review`

エラーの出ている入力欄を、離れたときや送信したときにだけ確かめ直さない。直した後もエラーが残り、直せたかどうかが分からない。入力中にも確かめ直し、直ったらすぐに消す。

```tsx
// NG：直しても、入力欄から離れるまでエラーが消えない
<Input value={title} onChange={e => setTitle(e.target.value)} onBlur={() => setError(validateTitle(title))} />

// OK：エラーが出ている間は、入力中にも確かめ直す
<Input
  value={title}
  onChange={e => {
    setTitle(e.target.value);
    if (error) setError(validateTitle(e.target.value));
  }}
  onBlur={() => setError(validateTitle(title))}
/>
```
