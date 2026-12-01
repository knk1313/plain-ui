# セグメントコントロール

同じデータの見せ方の切り替え（表と一覧など）は、`SegmentedControl` の中に `Segment` を2〜5個並べて置く。グループは `role="radiogroup"`、選択肢はネイティブの `<input type="radio">` で作り、矢印キーで隣へ移って選ぶ操作と、Tabキーで止まるのを選択中の選択肢だけにすることは、ブラウザに任せる。選択中の選択肢は使う側で持ち、`value` に渡して `onChange` で書き換える。

選択は、面（`primary`）と文字の色で示し、文字の太さと余白は変えない（[interaction/states.md](../interaction/states.md) の INTERACTION-015）。全体の高さは44pxで、選択肢の押せる範囲も44pxにする。

| 部品 | props | 値 | 決まり |
| --- | --- | --- | --- |
| `SegmentedControl` | `value` | 文字列 | 選択中の `Segment` の `value` |
| `SegmentedControl` | `onChange` | `(value: string) => void` | 選択肢を押したとき、矢印キーで移ったときに、選んだ `Segment` の `value` で呼ぶ |
| `SegmentedControl` | `aria-label`、`aria-labelledby` | 文字列 | 選択肢の並びの名前（「表示の形式」）。見える見出しがあれば `aria-labelledby` で結ぶ。どちらもないときは、開発時に `console.warn` で1回だけ知らせる |
| `SegmentedControl` | `disabled` | `true`、`false` | すべての選択肢を押せなくする |
| `Segment` | `value` | 文字列 | 選択肢を見分ける値。グループの中で重ならない値にする |
| `Segment` | `children` | 文字列 | 選択肢の文言。1語か2語の短い名前にし、折り返さない |
| `Segment` | `icon` | アイコンの要素 | 文言の前に置くアイコン。大きさ（`size-4`）と `aria-hidden="true"` だけを付け、色は部品が選択の状態に合わせて付ける |
| `Segment` | `aria-label` | 文字列 | `children` を省いたアイコンだけの選択肢の名前。必ず付ける。ないときは、開発時に `console.warn` で1回だけ知らせる。部品が同じ文字を `Tooltip` で見せる |
| `Segment` | `disabled` | `true`、`false` | その選択肢だけを押せなくする。押せない理由を近くに書く |
| `SegmentedControl` | `className` | 余白のクラス | 外側の配置だけに使う |

アイコンだけの選択肢は、`aria-label` の名前を、部品が `Tooltip` で目にも見せる。マウスを乗せたときと、キーボードでフォーカスしたときに出る（[ツールチップ](./tooltip.md)）。アイコンだけでは、何に切り替わるかが分からない人がいるためである。使う側で `Tooltip` を包まない。ツールチップの文字は、選択肢の `aria-describedby` で結ぶ。`aria-labelledby` で名前を付けたときは、名前の文字を部品が読めないので、ツールチップを出さない。アイコンだけの選択肢には、`aria-label` で名前を付ける。

```tsx
const view = searchParams.get("view") ?? "table";

<SegmentedControl aria-label="表示の形式" value={view} onChange={value => setSearchParams({ view: value }, { replace: true })}>
  <Segment value="table" icon={<TableIcon aria-hidden="true" className="size-4" />}>表</Segment>
  <Segment value="list" icon={<ListIcon aria-hidden="true" className="size-4" />}>一覧</Segment>
</SegmentedControl>

// アイコンだけの選択肢には、aria-label で名前を付ける
<SegmentedControl aria-label="表示の形式" value={view} onChange={setView}>
  <Segment value="table" aria-label="表" icon={<TableIcon aria-hidden="true" className="size-4" />} />
  <Segment value="list" aria-label="一覧" icon={<ListIcon aria-hidden="true" className="size-4" />} />
</SegmentedControl>
```
