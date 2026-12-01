# 日付カレンダー

月の日付を並べて1日を選ぶ入力は、`Calendar` で置く。月の日付を表（`role="grid"`）に並べ、矢印キーで日を移る。単体でも置き、入力欄と組み合わせた [日付ピッカー](./date-picker.md)（`DatePicker`）の中でも使う。フォームで日付を入力する欄には、`DatePicker` を使う。

選択は使う側で持つ。保存した日付を `value` に渡し、`onChange` で受け取った日付を保存する。どの月を見ているかは部品の中に持ち、`value` が外から変わったときは、その日の月を出す。日付は `Date` で受け渡し、時刻は見ない。`onChange` には、その日の0:00の `Date` を渡す。

今日は枠線と `aria-current="date"` で、選んだ日は `primary` の面と `aria-selected` で示す。日のボタンの読み上げの名前は「2026年11月24日」の形にする（[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」）。月の外の日は描かない。

`min` と `max` の外の日は押せなくし、矢印キーでも範囲の端で止める。選べる日のない月へは移らない。選べる範囲は、カレンダーの近くの補足の説明でも書く（「2026年12月1日から選べます。」）。押せない日が並ぶだけでは、なぜ押せないかが伝わらない（[interaction/permissions.md](../interaction/permissions.md) の INTERACTION-022）。

| props | 値 | 決まり |
| --- | --- | --- |
| `value` | `Date`、`null` | 選んだ日。まだ選んでいないときは `null` |
| `onChange` | `(date: Date) => void` | 日を押したとき（Enter キーと Space キーを含む）に、その日で呼ぶ。矢印キーで移っただけでは呼ばない |
| `min`、`max` | `Date` | 選べる最初の日と最後の日。省いた側は制限しない |
| `weekStartsOn` | `0`、`1` | 週の始まりの曜日。`0` が日曜、`1` が月曜。省いたときは日曜（日本の既定）。1つのアプリの中では、すべてのカレンダーで同じ値にする。利用者が設定で選べるアプリなら、その設定の値を渡す |
| `aria-label`、`aria-labelledby` | 文字列 | 何の日付を選ぶかの名前（「期限」など）。見える見出しがあれば `aria-labelledby` で結ぶ。渡すと、カレンダーの全体を `role="group"` にする |
| `className` | 余白のクラス | 外側の配置だけに使う |

幅は、44pxの日を8pxずつ離した7列で、356pxになる。390pxの画面でも、外周の16pxの余白の内側に収まる。ただし、余白を持つカード（`Card`）の中に置くと、390pxの画面では収まらない。狭い置き場所では、入力欄から開く `DatePicker`（[日付ピッカー](./date-picker.md)）を使う。

```tsx
const [dueDate, setDueDate] = useState<Date | null>(document.dueDate);

<div className="space-y-2">
  <p id="due-date" className="text-sm font-medium">期限</p>
  <p className="text-sm text-muted-foreground">2026年12月1日から選べます。</p>
  <Calendar aria-labelledby="due-date" value={dueDate} onChange={setDueDate} min={new Date(2026, 11, 1)} />
</div>
```

## 日付カレンダーの作り方

ネイティブの `<input type="date">` は、開いたカレンダーの見た目と週の始まりをブラウザが決め、単体で画面に置けない。そのため、表（`<table>`）に `role="grid"` を付けて自作し、キーボードの操作はWAI-ARIA Authoring Practices（APG）のDate Picker Dialog Exampleの中の grid に合わせる。

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 表の行と列の構造（`<table>`、`<th scope="col">`、`<td>`）。日のボタンを Enter キーと Space キーで押すこと。日付の書き方（`Intl.DateTimeFormat`） |
| 自作する | 左右の矢印キーで1日、上下の矢印キーで1週移ること。Home、Endで週の始めと終わりへ移ること。PageUp、PageDownで前と次の月の同じ日へ移り（その日がなければ月末）、Shiftキーを押しながらなら1年移ること。月の端を越えたら隣の月を出すこと。roving tabindexで、Tabキーで止まる日を1つ（選んだ日、なければ今日）にすること。`min` と `max` の外へ移らないこと。月の名前を `aria-live="polite"` にし、月が変わったことを読み上げで伝えること。前の月と次の月のボタン |
| 作らない | 日付の範囲（開始日と終了日）を選ぶこと、複数の日を選ぶこと、年や月を一覧から選ぶ操作、日付のライブラリと `Temporal`（主なブラウザの対応がそろってから移る） |

曜日の見出しは「日」「月」のように1文字で書き、`abbr` に「日曜日」を付けて、読み上げでは略さない形で読ませる。各日のボタンには、日付の全体（「2026年11月24日」）を名前に付ける。月の見出しが離れていても、何月何日かが伝わる。

前の月と次の月のボタンは、選べる日のない月へ移るときに `disabled` にせず、`aria-disabled` にして押しても何もしないようにする。続けて押していたボタンが `disabled` になると、フォーカスが外れて画面の先頭に飛ぶためである（`Button` の `pending` と同じ考え方）。日付の計算の小さな関数は、`lib/date.ts` に置く。
