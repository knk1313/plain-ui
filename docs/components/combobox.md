# コンボボックス

16個以上の選択肢から1つを選ぶ入力欄と、名前で探して選ぶ入力欄は、`Combobox` で置く。入力した語で候補を絞り、候補の中から1つを選ぶ。閉じた状態の見た目は `Select` とそろえ、開いた候補の一覧は `Select` の開いたリストと同じ面（`bg-popover`、`rounded-lg`、`shadow-md`）で描く。

候補の一覧は、入力欄を押したとき、下矢印キー（上矢印キー）を押したとき、文字を入力したときに開く。フォーカスは入力欄に置いたまま、上下の矢印キーで候補を移り（端では反対の端へ回る）、Enterキーで選ぶ。Escキーは、一覧だけを閉じ、入力した文字を取り消す。かな漢字の変換中は、矢印キー、Enterキー、Escキーを変換に任せ、確定してから絞る（[a11y.md](../a11y.md#かな漢字の変換中のキーを部品の操作に使わない) の A11Y-016）。入力欄から離れたときは、候補にない文字を残さず、選んでいる候補の名前に戻す。文字を消して離れたときは、選ぶのをやめる。

| props | 値 | 決まり |
| --- | --- | --- |
| `options` | `{ value: string; label: string; disabled?: boolean }` の配列 | 候補。並べた順に出す。`label` は一覧と入力欄に出し、絞り込みにも使う。`disabled` の候補は、一覧に残すが選べない（[選べない候補](#選べない候補)） |
| `value`、`defaultValue` | `value` の文字列か `null` | 選んでいる候補。`null` は何も選んでいない。`value` を省いたときは、部品の中に持つ |
| `onChange` | `(value: string \| null) => void` | 選んだ候補が変わったときに呼ぶ。文字を消して離れたときは `null` で呼ぶ |
| `filter` | `(option, query) => boolean` | 候補の絞り方。省いたときは、名前の部分一致（全角と半角、大文字と小文字を区別しない）。語が空のときは、呼ばずにすべての候補を出す |
| `emptyMessage` | 文字列 | 合う候補が0件のときに、一覧に出す文。読み上げにも伝える。省いたときは「一致する候補がありません。」 |
| `name` | 文字列 | フォームで、選んだ候補の `value` を送る名前。入力欄の文字は送らない |
| `aria-label`、`aria-labelledby` | 文字列 | 名前。`Field` で包まないときに付ける。名前がないと、開発時に `console.warn` で1回だけ知らせる |
| `className` | 余白と幅のクラス | 入力欄ではなく、矢印のアイコンを含む外側の要素に付く |

`placeholder`、`disabled`、`required`、`aria-*` のような `input` の標準の属性は、そのまま入力欄に渡す。`readOnly` のときは、一覧も開かない。ラベルとエラーは、`Input` と同じく `Field` で組にする。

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

## 選べない候補

候補の `disabled` を `true` にすると、その候補を一覧に残したまま、選べなくする。一覧では名前を薄くし（`opacity-50`）、カーソルを禁止の形にし、`role="option"` に `aria-disabled="true"` を付けて、選べないことを読み上げでも伝える（[状態](../interaction/states.md)の押せない状態）。

- 上下の矢印キーは、選べない候補を飛ばして、選べる候補だけを移る。端では、反対の端の選べる候補へ回る
- 語で絞ったときは、合う候補のうち、選べる先頭の候補を指す。合う候補がすべて選べないときは、どれも指さない
- 押しても選ばず、一覧も閉じない。入力欄から離れたときも、選べない候補の名前と同じ文字では選ばない

権限がなくて選べない候補を残すか隠すかは、ほかの操作と同じく、権限を得られる見込みで決める（[権限と状態による出し分け](../interaction/permissions.md#権限)）。見込みがないなら、`options` から外す。残すときは、選べない理由と権限の得方を、`Field` の `description` に書く。候補ごとの補足の文は出せない。

```tsx
<Field id="assignee" label="担当者" description="招待中の人は、参加するまで担当者にできません。">
  <Combobox
    options={members.map(member => ({ value: member.id, label: member.name, disabled: member.status === "invited" }))}
    value={assignee}
    onChange={setAssignee}
  />
</Field>
```

## 候補の数

候補の数に上限は設けず、一覧の描き方も変えない（見えている範囲だけを描く仮想化はしない）。一覧は高さ `max-h-60` でスクロールする。数千件のように、すべてを渡すと重くなる数の候補は、使う側で、入力した語でサーバーに問い合わせて絞り、`options` を差し替える。
