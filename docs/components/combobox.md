# コンボボックス

16個以上の選択肢から1つを選ぶ入力欄と、名前で探して選ぶ入力欄は、`Combobox` で置く。入力した語で候補を絞り、候補の中から1つを選ぶ。閉じた状態の見た目は `Select` とそろえ、開いた候補の一覧は `Select` の開いたリストと同じ面（`bg-popover`、`rounded-lg`、`shadow-md`）で描く。

候補の一覧は、入力欄を押したとき、下矢印キー（上矢印キー）を押したとき、文字を入力したときに開く。フォーカスは入力欄に置いたまま、上下の矢印キーで候補を移り（端では反対の端へ回る）、Enterキーで選ぶ。Escキーは、一覧だけを閉じ、入力した文字を取り消す。かな漢字の変換中は、矢印キー、Enterキー、Escキーを変換に任せ、確定してから絞る。入力欄から離れたときは、候補にない文字を残さず、選んでいる候補の名前に戻す。文字を消して離れたときは、選ぶのをやめる。

| props | 値 | 決まり |
| --- | --- | --- |
| `options` | `{ value: string; label: string }` の配列 | 候補。並べた順に出す。`label` は一覧と入力欄に出し、絞り込みにも使う |
| `value`、`defaultValue` | `value` の文字列か `null` | 選んでいる候補。`null` は何も選んでいない。`value` を省いたときは、部品の中に持つ |
| `onChange` | `(value: string \| null) => void` | 選んだ候補が変わったときに呼ぶ。文字を消して離れたときは `null` で呼ぶ |
| `filter` | `(option, query) => boolean` | 候補の絞り方。省いたときは、名前の部分一致（全角と半角、大文字と小文字を区別しない）。語が空のときは、呼ばずにすべての候補を出す |
| `emptyMessage` | 文字列 | 合う候補が0件のときに、一覧に出す文。読み上げにも伝える。省いたときは「一致する候補がありません。」 |
| `name` | 文字列 | フォームで、選んだ候補の `value` を送る名前。入力欄の文字は送らない |
| `aria-label`、`aria-labelledby` | 文字列 | 名前。`Field` で包まないときに付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 入力欄ではなく、矢印のアイコンを含む外側の要素に付く |

`placeholder`、`disabled`、`required`、`aria-*` のような `input` の標準の属性は、そのまま入力欄に渡す。ラベルとエラーは、`Input` と同じく `Field` で組にする。

```tsx
<Field id="assignee" label="担当者" required error={assigneeError}>
  <Combobox
    name="assignee"
    options={members.map(member => ({ value: member.id, label: member.name }))}
    value={assignee}
    onChange={setAssignee}
  />
</Field>

<Combobox
  aria-label="担当者"
  options={options}
  // 名前の読みでも探せるようにする
  filter={(option, query) => option.label.includes(query) || readingOf(option.value).startsWith(query)}
/>
```
