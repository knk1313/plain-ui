# 入力欄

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
