# 通知センター

通知センターは `NotificationCenter` で置く。開くボタンを押すと、ポップオーバー（[Popover](./popover.md)）で通知のパネルを開き、通知（[Notification](./notification.md)）を新しい順に並べる。ヘッダーのような、どの画面にもある場所に置く（[navigation/header-and-transition.md](../navigation/header-and-transition.md) の「ヘッダーと画面の移動」）。

通知と未読・既読の状態は、使う側が持つ。部品は、通知を開いたことと「すべて既読にする」を押したことを知らせるだけで、自分では既読にしない。既読にしたら、その通知の `unread` を `false` にして渡し直す。

## 開くボタンと未読の件数

開くボタンは、ベルのアイコン（Lucideの `Bell`）だけのボタン（`Button` の `ghost`、`size="icon"`）にする。ヘッダーの右端のような、どの画面にもある狭い場所に置き、通知のベルはアイコンだけで伝わるためである（[components.md](../components.md) の「操作と入力」）。名前の「通知」は、読み上げの名前にし、目で見る人にはツールチップ（[Tooltip](./tooltip.md)）で見せる。押せる範囲は44px四方にする。

未読の通知があるときは、アイコンの右上に、未読の件数を数で重ねて出す（`Badge` の `info`）。100件以上は「99+」と出し、読み上げでは正確な件数を「通知、未読120件」のように読む。未読がないときは、件数を出さない。

未読があることを、色の点だけで示さない（COMPONENTS-075）。色の見分けにくい人と、読み上げで使う人に伝わらない。

## パネル

パネルの上に、見出しの「通知」と、「すべて既読にする」のボタンを置く。その下に、通知を `ul` と `li` で並べ、通知の間に区切り線を引く。区切り線はパネルの端から端まで引く。通知が多いときは、一覧だけを縦にスクロールし、見出しと「すべて既読にする」はパネルの上に残す。

パネルの幅は384pxにする。通知の題は1文で長くなりやすく、ほかのポップオーバーの320pxでは折り返しが増えるためである。768px未満では、画面の幅いっぱいに広げる。開くボタンはヘッダーの右端に置くことが多く、ボタンの左端にそろえて出すと、狭い画面では画面の右にはみ出すためである。

| 状態 | パネルの中身 |
| --- | --- |
| 未読がある | 見出し、「すべて既読にする」、通知の一覧 |
| 未読がない | 見出し、通知の一覧。「すべて既読にする」は、押しても何も変わらないので出さない（[interaction/permissions.md](../interaction/permissions.md#その状態で意味のない操作を押せないまま並べない) の INTERACTION-021） |
| 0件 | 見出しと、空の状態（`EmptyState`）の「まだ通知はありません。」。次の操作はないので、ボタンは置かない |

取得に失敗したときは、0件として見せない（COMPONENTS-011）。通知センターは取得を受け持たないので、失敗したときの見せ方は使う側が決める。

## 既読にする時機

通知を既読にするのは、次の2つのときだけにする。パネルを開いただけでは、既読にしない（COMPONENTS-076）。

- 通知を押して開いたとき（`onOpen`）。その通知だけを既読にする
- 「すべて既読にする」を押したとき（`onMarkAllAsRead`）。すべての通知を既読にする

通知を押して開いたら、`onOpen` を呼んだ後に、パネルを閉じる。フォーカスは開くボタンへ戻る。ルーターで画面を移すときは、`onOpen` で `event.preventDefault()` してから移す。通知の中の操作のボタン（`actions`）を押したときは、パネルを閉じない。

「すべて既読にする」を押したら、フォーカスをパネルの見出しへ移す。未読がなくなるとボタンが消え、フォーカスが行き場を失うためである。

| props | 値 | 決まり |
| --- | --- | --- |
| `notifications` | 通知の配列 | 新しい順に渡す。1件は `id`、`title`、`body`、`time`、`unread`、`href`、`actions` を持つ。`id` 以外の意味は `Notification` の同じ名前の props と同じ（`body` は `Notification` の `children`） |
| `now` | `Date` | 今からの時間を数える基準。全部の通知に同じ値を渡す。省くとブラウザで描いた時点の時刻 |
| `onOpen` | `(notification, event) => void` | 通知を押して開いたときに呼ぶ。呼んだ後にパネルを閉じる |
| `onMarkAllAsRead` | `() => void` | 「すべて既読にする」を押したときに呼ぶ |
| `className` | 余白と幅のクラス | 外側の配置だけに使う。開くボタンに付く |

```tsx
const [notifications, setNotifications] = useState(initialNotifications);

<NotificationCenter
  notifications={notifications}
  now={now}
  onOpen={opened => setNotifications(items => items.map(item => (item.id === opened.id ? { ...item, unread: false } : item)))}
  onMarkAllAsRead={() => setNotifications(items => items.map(item => ({ ...item, unread: false })))}
/>
```

## 通知センターの作り方

開閉、フォーカスの移し方と戻し方、置き方は、`Popover` に任せる（[ポップオーバーの作り方](./popover.md#ポップオーバーの作り方)）。`Popover` の `size="lg"` で幅を広げ、`icon` でベルのアイコンだけの開くボタンにし（名前はツールチップと読み上げで示す）、`badge` で未読の件数を開くボタンに添え、`children` に関数を渡して受け取る閉じる関数で、通知を開いたときにパネルを閉じる。

開いたときのフォーカスは、`Popover` の決まりどおり、中の最初のフォーカスできる要素へ移る。未読があれば「すべて既読にする」、なければ最初の通知のリンクである。

未読の件数は、色の面と数を見せ、読み上げ用の文字（`sr-only`）で「、未読3件」を足す。見せる数（「99+」）は `aria-hidden` にし、読み上げでは正確な件数だけを読む。

## 禁止事項

### 未読があることを色の点だけで示さない

決まり：`COMPONENTS-075`、検査：`review`

開くボタンに、色の点（赤い丸など）だけを付けて、未読があることを示さない。色の見分けにくい人に伝わらず、読み上げでは何も読まれない。件数を数で見せ、読み上げでも件数を読む（[color/contrast.md](../color/contrast.md#状態を色だけで示さない) の「状態を色だけで示さない」）。`NotificationCenter` を使えば、数と読み上げがそろう。

```tsx
// NG：色の点だけで、読み上げでは「通知」としか読まない
<Button variant="ghost" size="icon" aria-label="通知" className="relative">
  <BellIcon aria-hidden="true" className="size-4" />
  {unreadCount > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-danger-solid" />}
</Button>

// OK：件数を数で見せ、読み上げでは「通知、未読3件」と読む
<NotificationCenter notifications={notifications} onOpen={markAsRead} onMarkAllAsRead={markAllAsRead} />
```

### パネルを開いただけで既読にしない

決まり：`COMPONENTS-076`、検査：`review`

通知センターのパネルを開いたときに、すべての通知を既読にしない。開いて見ただけで未読の印が消え、まだ読んでいない通知や、対応が要る通知を見失う。既読にするのは、通知を押して開いたときと、「すべて既読にする」を押したときだけにする（[既読にする時機](#既読にする時機)）。

```tsx
// NG：開くボタンを押しただけで、すべてを既読にする
<div onClick={markAllAsRead}>
  <NotificationCenter notifications={notifications} onMarkAllAsRead={markAllAsRead} />
</div>

// OK
<NotificationCenter notifications={notifications} onOpen={markAsRead} onMarkAllAsRead={markAllAsRead} />
```
