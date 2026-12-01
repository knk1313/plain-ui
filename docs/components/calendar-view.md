# 予定のカレンダー

月や週の予定を並べる画面の区画は、`CalendarView` で置く。予定を見て、押した予定の詳しい内容を開くためのブロックで、表示だけを持つ。予定の追加、ドラッグでの移動や長さの変更は作らない。予定を足す・直す操作は、使う側が「予定を追加する」のボタンとダイアログ（[dialog.md](./dialog.md)）で作る。

1日を選ぶ入力は、[日付カレンダー](./calendar.md)（`Calendar`）を使う。`CalendarView` は日を選ばせず、選んだ日を持たない。

表示の期間（`view`）と表示する日（`date`）は、使う側が持つ。部品は、「今日」、前と次の期間のボタン、「月」「週」の切り替え、「ほか◯件」を押したときに、移りたい先を `onViewChange` と `onDateChange` で知らせる。開き直したり共有したりしたときに同じ期間を開けるように、どちらもURLのクエリに持つ（COMPONENTS-061）。

予定を押すと、`onEventClick` にその予定を渡す。詳しい内容は、ダイアログかドロワーで開く（COMPONENTS-062）。`onEventClick` を省くと、予定を押せない文字で描く。

| props | 値 | 決まり |
| --- | --- | --- |
| `view` | `"month"`、`"week"` | 表示の期間。URLのクエリから読んだ値を渡す |
| `onViewChange` | `(view) => void` | 「月」「週」を選んだとき、「ほか◯件」を押したとき（`"week"`）に呼ぶ |
| `date` | `Date` | 表示する月や週に含まれる日。時刻は見ない |
| `onDateChange` | `(date: Date) => void` | 「今日」、前と次の期間のボタン、「ほか◯件」を押したときに、次に表示する日で呼ぶ |
| `events` | `CalendarEvent[]` | 表示する予定。`id`（重ならない文字列）、`title`、`start`、`end`（省いたときは `start` と同じ）、`allDay` を持つ。時刻は `title` に書かず、`start` と `end` に渡す |
| `onEventClick` | `(event: CalendarEvent) => void` | 予定を押したとき（Enter キーと Space キーを含む）に呼ぶ。省くと、予定を押せない文字で描く |
| `weekStartsOn` | `0`、`1` | 週の始まりの曜日。`0` が日曜、`1` が月曜。省いたときは日曜。`Calendar` と同じ値にする |
| `className` | 余白のクラス | 外側の配置だけに使う |

```tsx
const [searchParams, setSearchParams] = useSearchParams();
const view = searchParams.get("view") === "week" ? "week" : "month";
const date = parseDate(searchParams.get("date")) ?? new Date();
const [opened, setOpened] = useState<CalendarEvent | null>(null);

<CalendarView
  view={view}
  onViewChange={next => setSearchParams(params => (params.set("view", next), params))}
  date={date}
  onDateChange={next => setSearchParams(params => (params.set("date", toQueryDate(next)), params))}
  events={events}
  onEventClick={setOpened}
/>
<Dialog open={opened !== null} onClose={() => setOpened(null)} title={opened?.title ?? ""}>…</Dialog>
```

## 表示

| 表示 | 並べ方 |
| --- | --- |
| 月 | 曜日を列にした表に、その月の日を週ごとの行で並べる。月の外の日は描かない（`Calendar` と同じ）。1日のセルに並べるのは3行までにし、4件以上あるときは、2件と「ほか◯件」にする。「ほか◯件」を押すと、その日を含む週の表示に移り、その日の列の見出しへフォーカスを移す |
| 週 | 7日を列にした表に、その日の予定をすべて縦に並べる。予定は時刻と名前を2行に書き、時刻のない予定は「終日」と書く。1時間ごとの目盛りの行は作らない |
| 狭い幅（置き場所が768px未満） | 表を隠し、月か週の中で予定のある日だけを、「2026年12月8日（火）」の見出しと一緒に縦に並べる。予定のない期間は「この月の予定はありません。」と書く。7列の表は1列が50px足らずになり、予定の名前が読めない（[layout/mobile.md](../layout/mobile.md)） |

1日の中の予定は、時刻のない予定（終日の予定と、前の日から続いて次の日まで続く予定）を上に、時刻のある予定を始まりの早い順に並べる。何日かにまたがる予定は、またがる日ごとに出し、始まりの日に始まりの時刻を、終わりの日に「〜11:00」の形で終わりの時刻を書く。時刻のある予定が翌日の0:00ちょうどに終わるときは、前の日までに出す。予定は、どれも同じ面（`secondary`）で描き、色で種類を分けない。

狭い幅への切り替えは、画面の幅ではなく、`CalendarView` の幅（コンテナクエリ）で決める（[layout/responsive.md](../layout/responsive.md) の LAYOUT-013）。サイドバーの横に置いても、表がはみ出さない。

今日は、日の数字を `primary` の面で示し、セル（週の表示では列の見出し、狭い幅では日の項目）に `aria-current="date"` を付ける。狭い幅の一覧では、日付の見出しの後ろに「今日」のバッジを付ける。

週の始まりは、`weekStartsOn` で決め、1つのアプリの中で `Calendar` と同じ値にする。

## 読み上げ

月の表示の曜日の見出しは「日」「月」のように1文字で書き、`abbr` に「日曜日」を付ける。日のセルには、見た目の数字とは別に、読み上げ用の日付の全体（「2026年12月8日」）を書く。週の表示の列の見出しは、「2026年12月8日火曜日」と読ませる。表には、期間の名前（「2026年12月」「2026年12月6日〜12月12日」）を `aria-labelledby` で付ける。期間の名前は `aria-live="polite"` にし、期間が変わったことを読み上げで伝える。

予定のボタンの名前は「10:00 定例会議」の形にする。「ほか◯件」の名前には、押すと何が起きるか（「ほか2件。2026年12月8日を含む週を表示する」）を、見えない文字で続ける。

## 押せる範囲

週の表示と狭い幅の一覧の予定は、押せる範囲を44px以上にする。月の表示の予定と「ほか◯件」は、1日のセルに3行を並べるため、見た目と押せる範囲を24px（WCAG 2.2 AAの下限）にし、8px（`space-y-2`）ずつ離す。44pxにすると、6週ある月が画面の高さを大きく超える（[layout/hit-area.md](../layout/hit-area.md)）。

## 予定のカレンダーの作り方

| 分け方 | 内容 |
| --- | --- |
| ネイティブに任せる | 表の行と列の構造（`<table>`、`<th scope="col">`、`<td>`）と、セルから見出しを辿る読み上げ。予定のボタンを Enter キーと Space キーで押すこと。日付と時刻の書き方（`Intl.DateTimeFormat`） |
| 今ある部品で組む | 「今日」と前と次の期間のボタン（`Button`）、「月」「週」の切り替え（`SegmentedControl`）、狭い幅の「今日」（`Badge`） |
| 自作する | 月と週の表、予定を日ごとに分けて並べること、「ほか◯件」と週の表示への移動、狭い幅の一覧への切り替え |
| 作らない | 予定の追加、ドラッグでの移動と長さの変更、1時間ごとの目盛りの行、日の表示と年の表示、予定の色分け、矢印キーで日を移る操作（`role="grid"`。予定のボタンへは Tab キーで移る）、日付のライブラリと `Temporal` |

日付の計算と書き方は、`Calendar` と同じく `lib/date.ts` の関数（`Date` と `Intl.DateTimeFormat`）で書く。期間の書き方（`formatDateRange`）は、`Intl.DateTimeFormat#formatRange` を使わない。実行する環境によって「2026/11/30～2026/12/06」の形になり、[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」の書き方からずれる。

## 禁止事項

### 表示の期間を、部品の外の状態だけに持たない

決まり：`COMPONENTS-061`、検査：`review`

`view` と `date` を、`useState` のような画面の中の状態だけに持たない。開き直したり、URLを共有したりしたときに、見ていた月や週が今日の月に戻る。URLのクエリに持ち、そこから読んだ値を渡す（[list.md](../list/paging.md#一覧の状態とurl) と同じ考え方）。

```tsx
// NG：開き直すと、今日の月に戻る
const [date, setDate] = useState(new Date());
<CalendarView view={view} onViewChange={setView} date={date} onDateChange={setDate} events={events} />

// OK：URLのクエリ（?view=week&date=2026-12-08）から読む
<CalendarView view={viewFromQuery} onViewChange={setViewQuery} date={dateFromQuery} onDateChange={setDateQuery} events={events} />
```

### 予定を押したときに、別のページへ移らない

決まり：`COMPONENTS-062`、検査：`review`

`onEventClick` で、予定の詳しいページへ移らない。予定はボタンで描くため、ボタンでページを移すことになる（[components/prohibitions.md](./prohibitions.md) の COMPONENTS-001）。見ていた月や週から離れ、戻ったときに位置を見失う。詳しい内容と編集の操作は、ダイアログかドロワーで開く。

```tsx
// NG
<CalendarView … onEventClick={event => router.push(`/events/${event.id}`)} />

// OK
<CalendarView … onEventClick={setOpened} />
<Dialog open={opened !== null} onClose={() => setOpened(null)} title={opened?.title ?? ""}>…</Dialog>
```
