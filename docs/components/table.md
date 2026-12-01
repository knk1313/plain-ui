# 表

表の見出しの行は、`bg-muted` の面に `text-sm font-medium text-muted-foreground` で書く。行と行の間は、`border-b` の線で区切る。1行おきに色を変える縞模様は付けない。

並べ替えのできる列は、見出しをボタンにし、並べ替えの向きを矢印のアイコンと `aria-sort` で示す。

`Table`、`TableHead`、`TableBody`、`TableRow`、`TableHeaderCell`、`TableCell` は、`ref` をそれぞれの要素（`table`、`thead`、`tbody`、`tr`、`th`、`td`）に渡す。React 18 でも受け取れるように、`forwardRef` で包んである。

## 禁止事項

### 表に縞模様を付けない

決まり：`COMPONENTS-018`、検査：なし（lint の予定）

表の行を、1行おきに色を変える縞模様にしない。行の区切りは `border-b` の線で示す。

```tsx
// NG
<tr className="even:bg-muted">…</tr>

// OK
<tr className="border-b">…</tr>
```
