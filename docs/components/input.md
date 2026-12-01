# 入力欄

1行の文字の入力には `Input` を使う。`ref` は `input` の要素に渡す。フォーカスを移す先を、DOM を探さずに受け取れる。React 18 でも受け取れるように、`forwardRef` で包んである。

## 禁止事項

### 入力欄の種類を内容に合わせ忘れない

決まり：`COMPONENTS-019`、検査：`review`

メールアドレスや数値の入力欄を、`type="text"` のままにしない。スマートフォンで、入力に合ったキーボードが出ない。`type`、`inputMode`、`autoComplete` を内容に合わせる。

```tsx
// NG
<input id="share-email" type="text" />

// OK
<input id="share-email" type="email" autoComplete="email" />
<input id="page-count" type="text" inputMode="numeric" />
```
