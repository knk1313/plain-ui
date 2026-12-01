# 複数行の入力欄

コメントや説明のような、複数行の文章の入力には `Textarea` を使う。枠線、フォーカス、無効、エラーの見た目は `Input` と同じにする。ラベルとエラーは、`Input` と同じく `Field` で結び付ける。

高さは、入力に合わせて伸ばし（`field-sizing: content`）、最大の高さ（`max-h-60`、240px）を超えたら中をスクロールする。最小の高さは3行（`min-h-24`）にする。`field-sizing` に対応しないブラウザでは、`rows` の行数の固定の高さになり、あふれた分は中をスクロールする。どちらのブラウザでも、縦方向だけ大きさを変えられる（`resize-y`）。

| props | 値 | 決まり |
| --- | --- | --- |
| `rows` | 数値 | 省いたときは3。`field-sizing` に対応しないブラウザでの高さになる。対応するブラウザでは、高さは入力に合わせて決まる |
| `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `ref` | `Ref<HTMLTextAreaElement>` | `textarea` の要素を受け取る。フォーカスを移す先や、[コンポーザーパネル](./composer-panel.md)の `anchor` に使う。React 18 でも受け取れる（`forwardRef`） |

`disabled`、`required`、`maxLength`、`aria-*` のような `textarea` の標準の属性は、そのまま受け取る。

```tsx
<Field id="comment" label="コメント" error={error}>
  <Textarea
    value={comment}
    onChange={e => {
      setComment(e.target.value);
      // エラーが出ている間だけ、入力中にも確かめ直す（form.md）
      if (error) setError(validateComment(e.target.value));
    }}
    onBlur={() => setError(validateComment(comment))}
  />
</Field>
```
