# 入力欄

1行の文字の入力には `Input` を使う。`ref` は `input` の要素に渡す。フォーカスを移す先を、DOM を探さずに受け取れる。React 18 でも受け取れるように、`forwardRef` で包んである。

## 禁止事項

### 入力欄の種類を内容に合わせ忘れない

決まり：`COMPONENTS-019`、検査：`review`

メールアドレスや数字の入力欄を、`type="text"` のままにしない。スマートフォンで、入力に合ったキーボードが出ない。`type`、`inputMode`、`autoComplete` を内容に合わせる。部数や金額のような量を表す数値は、入力欄ではなく `NumberField` で置く（[数値フィールド](./number-field.md)）。郵便番号のような、数字で書くが量ではない値は、`inputMode="numeric"` を付ける。

```tsx
// NG
<input id="share-email" type="text" />

// OK
<input id="share-email" type="email" autoComplete="email" />
<NumberField id="page-count" min={1} unit="部" />
<input id="postal-code" type="text" inputMode="numeric" autoComplete="postal-code" />
```
