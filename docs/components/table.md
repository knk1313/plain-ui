# 表

表の見出しの行は、`bg-muted` の面に `text-sm font-medium text-muted-foreground` で書く。行と行の間は、`border-b` の線で区切る。1行おきに色を変える縞模様は付けない。

並べ替えのできる列は、見出しをボタンにし、並べ替えの向きを矢印のアイコンと `aria-sort` で示す。`SortableHeader` を、`TableHeaderCell` の代わりに置く。見出しの中のボタンは、`Button` の `muted` の `sm` で描く。

| props（`SortableHeader`） | 値 | 決まり |
| --- | --- | --- |
| `children` | 文字列 | 列の名前 |
| `direction` | `ascending`、`descending`、`none` | 並べ替えの向き。`aria-sort` と矢印のアイコンになる。並べ替えていない列は `none` |
| `onSort` | 関数 | 見出しを押したときに呼ぶ。次の向きは使う側で決める |
| `className` | 揃えと隠す列の条件のクラス | 揃え（`text-right`）と、隠す列の条件（`hidden @3xl:table-cell`）だけに使う |

```tsx
<TableHead>
  <TableRow>
    <SortableHeader direction={sort.key === "title" ? sort.direction : "none"} onSort={() => sortBy("title")}>
      タイトル
    </SortableHeader>
    <TableHeaderCell>状態</TableHeaderCell>
  </TableRow>
</TableHead>
```

セルの `className` で渡してよいクラスは、決まっている。`TableHeaderCell` は、揃え（`text-right`）と隠す列の条件（`hidden @3xl:table-cell`）だけにする。`TableCell` は、折り返す列の最小の幅（`min-w-48`）、短い値の `whitespace-nowrap`、揃え、隠す列の条件だけにする。色、余白、文字の大きさは上書きしない（[props.md](./props.md) の `className`）。

`Table`、`TableHead`、`TableBody`、`TableRow`、`TableHeaderCell`、`TableCell` は、`ref` をそれぞれの要素（`table`、`thead`、`tbody`、`tr`、`th`、`td`）に渡す。React 18 でも受け取れるように、`forwardRef` で包んである。

## 禁止事項

### 表に縞模様を付けない

決まり：`COMPONENTS-018`、検査：`lint:markup`

表の行を、1行おきに色を変える縞模様にしない。行の区切りは `border-b` の線で示す。

```tsx
// NG
<tr className="even:bg-muted">…</tr>

// OK
<tr className="border-b">…</tr>
```
