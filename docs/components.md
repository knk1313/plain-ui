# コンポーネント

このドキュメントでは、部品ごとの使い方と、通知や状態、表の見せ方を決める。

同じ役割のUIには、共通のコンポーネントを使う。見た目と操作の振る舞いをそろえ、画面ごとの違いは、必要な状態や文言で表す。

## 部品のドキュメントの置き場所

部品ごとの使い方、props、例、作り方、その部品の禁止事項は、`docs/components/<部品>.md` に1部品1ファイルで書く。ファイル名は、部品のディレクトリ（`components/<部品>/`）の名前と同じにする。このファイルは索引とし、部品の一覧、選ぶ部品の使い分け、共通の props、部品をまたぐ禁止事項だけを置く。

決まりの名前（`COMPONENTS-012` など）は、部品のファイルに移した後も変えていない。名前で探すときは、`docs/components.md` と `docs/components/` の中を探す。

部品のファイルのない `Card` と `Label` の決まりは、この索引の本文（「まとめ方と切り替え」と「操作と入力」）に書く。ナビゲーションの部品（`Breadcrumb`、`Header`、`NavGroup`）の決まりは [navigation.md](./navigation.md) に書く。ナビゲーションの部品は、部品のファイルのあるもの（`NavGroup`、`Sidebar`）も含めて、この索引の「ナビゲーション」に挙げる。

### 部品のドキュメントを足すとき

1. `docs/components/<部品のディレクトリ名>.md` を作る。`# <部品の名前>` の見出しから始め、使い方、props の表、例、作り方（`## <部品の名前>の作り方`）、`## 禁止事項` の順に書く。ない節は省く
2. この索引の、ストーリーの `title` の分類と同じ見出しの一覧に、1行だけ足す。一覧はファイル名のアルファベット順に並べ、その順の位置に差し込む。末尾には足さない。並行するPRが同じ行を取り合わないようにするためである
3. その部品だけの禁止事項は、部品のファイルの `## 禁止事項` に書く。名前は `COMPONENTS-<番号>` にし、番号は `docs/components.md` と `docs/components/` を合わせた中で一番大きい番号の次にする（[rules.md](./rules.md)）。`pnpm check:docs` で、名前の行と重複を確かめる
4. 部品をまたぐ禁止事項だけを、この索引の `## 禁止事項` に足す

## 操作と入力

ボタンは操作の実行に、リンクはページの移動に使う。1つの画面やダイアログで最も重要な操作を1つ決め、主要なボタン（`bg-primary`）で示す。

入力欄には、関連付けたラベルを付ける。入力のエラーは、その入力欄のすぐ下に出し、どう直せばよいかを書く。入力を確かめる時機、エラーを消す時機、送信したときのエラーのまとめ、送信中と送信後の振る舞い、プレースホルダと初期値と補足の説明の使い分けは [form.md](./form.md) に書く。

必須の項目は、ラベルの後ろに「必須」と書いて示す。`*` のような記号だけで示さない。すべての項目が必須のフォームでは、「すべての項目が必須です。」とフォームの先頭に書き、項目ごとには付けない。

オンとオフの切り替えは、押した時点で反映するかどうかで、スイッチとチェックボックスを使い分ける。通知の設定のように、押した時点で反映し、保存のボタンが要らない切り替えには、スイッチを使う。フォームの中で、保存のボタンを押すまで反映しない選択と、一覧の行を選ぶことには、チェックボックスを使う。

アイコンは、文字と組み合わせる。ただし、「閉じる」「メニューを開く」のような、アイコンだけで操作が伝わるボタンは、アイコンだけのボタン（`size="icon"`）にしてよい。アイコンだけのボタンには、`aria-label` で名前を付ける。

部品の決まりは、次のファイルに書く。

- [ボタン](./components/button.md)（`Button`）
- [日付カレンダー](./components/calendar.md)（`Calendar`）
- [チェックボックス](./components/checkbox.md)（`Checkbox`）
- [チップ](./components/chip.md)（`Chip`）
- [閉じるボタン](./components/close-button.md)（`CloseButton`）
- [コンボボックス](./components/combobox.md)（`Combobox`）
- [日付ピッカー](./components/date-picker.md)（`DatePicker`）
- [ラベル、エラー、補足の説明](./components/field.md)（`Field`、`FieldError`）
- [ファイルアップロード](./components/file-upload.md)（`FileUpload`）
- [フォームのまとまり](./components/form-section.md)（`FormSection`）
- [手順の表示](./components/form-steps.md)（`FormSteps`）
- [入力欄](./components/input.md)（`Input`）
- [ボタンの見た目のリンク](./components/link-button.md)（`LinkButton`）
- [数値フィールド](./components/number-field.md)（`NumberField`）
- [確認のコードの入力欄](./components/otp-input.md)（`OtpInput`）
- [ラジオボタン](./components/radio.md)（`RadioGroup`、`Radio`）
- [検索欄](./components/search-field.md)（`SearchField`）
- [セレクト](./components/select.md)（`Select`）
- [本文へ移動のリンク](./components/skip-link.md)（`SkipLink`）
- [スライダー](./components/slider.md)（`Slider`）
- [スイッチ](./components/switch.md)（`Switch`）
- [タググループ](./components/tag-group.md)（`TagGroup`）
- [本文の中のリンク](./components/text-link.md)（`TextLink`）
- [複数行の入力欄](./components/textarea.md)（`Textarea`）
- [時刻フィールド](./components/time-field.md)（`TimeField`）
- [トークン入力](./components/token-input.md)（`TokenInput`）
- [ツールチップ](./components/tooltip.md)（`Tooltip`）
- [保存していない変更の確認](./form/unsaved-changes.md)（`useUnsavedChanges`）。部品ではなくフックだが、`components/` から配るので、ここに挙げる

### 選ぶ部品の使い分け

選択肢から1つ選ぶ部品は、選択肢の数と選び方で決める。

| 選択肢 | 部品 |
| --- | --- |
| 5個までで、見比べて選ぶ | ラジオボタン |
| 6〜15個 | `Select` |
| 16個以上か、名前で探して選ぶ | コンボボックス |

オンとオフを切り替える部品は、反映する時機で決める。押したらすぐに反映するものはスイッチにし、保存のボタンを押してから反映するものはチェックボックスにする。

### props

見た目は、propsで選ぶ。propsは、どのコンポーネントでも同じ名前と値にし、増やしすぎない。`disabled`、`type`、`aria-*` のような標準の属性は、そのまま受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `variant`（ボタン） | `primary`、`secondary`、`ghost`、`muted`、`danger` | 省いたときは `secondary`。`primary` は1つの画面やダイアログに1つだけ。`muted` は、表の並べ替えの見出しのような補助的な操作に使い、`ghost` と同じ面に `muted-foreground` の文字で描く。`danger` は、画面に置くときも確認ダイアログの中でも、`secondary` の面に `danger-text` の文字で描く |
| `variant`（バナー、バッジ） | `interactive`、`danger`、`success`、`warning`、`info`、`inactive`、`neutral` | 状態の色のくくりに合わせる。`neutral` は状態を示さないときに使う |
| `size`（ボタン） | `sm`、`md`、`lg`、`icon`、`icon-sm` | 見た目の高さは、`sm` が32px、`md` が44px、`lg` が48px。どの値でも、押せる範囲を44px以上にする。`sm` は、見た目の外に押せる範囲を広げて44pxにする。`icon` はアイコンだけのボタンに使い、`aria-label` を必ず付ける。`icon-sm` は、入力欄の中のように44pxの見た目が収まらない場所に置くアイコンだけのボタンに使う。見た目は32px四方にし、押せる範囲は見えない領域で44×44pxに広げる |
| `disabled`（ボタン） | `true`、`false` | 押せなくする。`disabled` の属性ではなく `aria-disabled` で描き、フォーカスは止めたまま、押しても送信しても何もしない。押せない理由を近くに書き、`aria-describedby` で結ぶ（[interaction/states.md](./interaction/states.md) の押せない状態） |
| `pending`（ボタン） | `true`、`false` | 押した後の処理中を示す。`true` の間は、スピナーと `pendingLabel` を出し、`aria-busy` を付け、押しても送信しても何もしない。`disabled` にはせず `aria-disabled` にし、押したボタンからフォーカスを外さない。処理を持つボタンには、処理していない間も `false` を渡す。渡すと、2つの文言の長いほうで幅を保つ（[interaction/states.md](./interaction/states.md) の INTERACTION-014） |
| `pendingLabel`（ボタン） | 文字列 | 処理中の文言。「保存中」のように、何をしているかを書く。省いたときは「処理中」 |
| `className` | 余白と幅のクラス | `mt-4`、`w-full` のような外側の配置だけに使う。色や角の丸みのような、部品の見た目は上書きしない。ただし、`Skeleton` の大きさ（`h-4 w-48` のような高さと幅）と、表のセルの揃えと折り返し（`text-center`、`whitespace-nowrap` など）は、`className` で渡してよい。部品どうしを組み合わせるときの表示の切り替え（`DataTable` が内側の `Select` に渡す `hidden @3xl:block` など、幅で出し分けるクラス）も、外側の配置の範囲として認める。部品の見た目は変えず、置く場所の幅で、出すかどうかだけを決めるためである。どちらも使う場所ごとに変わり、propsにすると数が増えすぎるためである |

```tsx
<Button variant="primary">保存する</Button>
<Button variant="danger">ゴミ箱に移動する</Button>
<Button variant="ghost" size="icon" aria-label="共有する"><ShareIcon aria-hidden="true" className="size-4" /></Button>
<Banner variant="warning">容量が残りわずかです。</Banner>
```

## 通知と状態

通知と状態は、次のコンポーネントで示す。入力のエラーと、対応が必要な通知は、利用者が確かめられる位置に残す。

部品の決まりは、次のファイルに書く。

- [バッジ](./components/badge.md)（`Badge`）
- [バナー](./components/banner.md)（`Banner`）
- [空の状態](./components/empty-state.md)（`EmptyState`）
- [エラーの状態](./components/error-state.md)（`ErrorState`）
- [エラーのまとめ](./components/error-summary.md)（`ErrorSummary`）
- [通知](./components/notification.md)（`Notification`）
- [プログレス](./components/progress.md)（`Progress`）
- [返答ローダー](./components/reply-loader.md)（`ReplyLoader`）
- [スケルトン](./components/skeleton.md)（`Skeleton`）
- [スピナー](./components/spinner.md)（`Spinner`）
- [トースト](./components/toast.md)（`Toast`）

### 処理中の示し方の使い分け

処理中の示し方は、処理の長さが分かるかと、何を待っているかで決める。

| 処理 | 示し方 |
| --- | --- |
| 全体の量と済んだ量が分かり、数秒より長くかかる（アップロード、書き出し、まとめての取り込み） | `Progress` に値を渡す |
| 上の処理で、全体の量がまだ分からない間（準備中） | `Progress` の値なし。量が分かったら、同じ棒に値を渡す |
| 長さが分からない短い処理（保存、送信、1件の削除） | `Spinner`。ボタンを押した後の処理中なら、`Button` の `pending` |
| 内容の読み込み | `Skeleton`（COMPONENTS-010） |

長さが分からない処理に、値なしの `Progress` を使い続けない。いつ終わるかの手がかりがないまま棒を見せると、止まっているのか進んでいるのかが分からない。終わるまで量の分からない処理は、`Spinner` と、「書き出し中」のような何をしているかの文言で示す。

## まとめ方と切り替え

カードは、関連する情報や操作を1つにまとめる面として使う。ふだんの面の境目は、枠線か余白で示す。

タブは、「コメント」「履歴」のように、同じ対象の表示する内容を切り替えるときに使う。開き直したり共有したりしたときに同じ内容を開けるように、選択中のタブはURLで復元できるようにする。タブの名前とパネルの見出しが同じなら、見出しは省く。

アコーディオンは、よくある質問や詳しい設定のように、全体を見渡してから一部だけを読む項目を、縦に並べて畳むときに使う。タブとは、1つだけを見せて切り替えるか、並べたまま開くかで使い分ける。区画を切り替えて1つだけ見せ、選んだものをURLで復元したいならタブにする。項目の名前を並べて全体を見せ、いくつかを同時に開いて見比べたいとき、狭い幅で横に並べられないときはアコーディオンにする。すべての人が読む大事な情報は、畳まずに本文に書く。

同じデータの見せ方の切り替え（表と一覧など）には、セグメントコントロールを使う。中身ごと替わる区画の切り替えには、タブを使う。フォームで送る値を選ぶときは、ラジオボタンを使う。

メニューは、関連する操作が2つ以上あるときに使う。操作が1つなら、直接押せるボタンを置く。削除のような破壊的な操作は、ほかの項目と区切って末尾に置く。

ボタングループは、「縮小する」と「拡大する」のような、同じ対象に対する関係の深い操作を、くっつけて1つのまとまりに見せるときに使う。押すたびに操作を実行するボタンの並びであり、選んだ状態を残さない。選んだ1つを残して見せ方を切り替えるなら、ボタングループではなくセグメントコントロールを使う。関係の薄い操作は、くっつけずに `gap-2` で離して並べる（[余白](./spacing.md)の「並べたボタンの間」）。

区切り線は、余白だけでは区画や項目の境目が分からないときに引く。余白で足りるときは、線を引かない（[余白](./spacing.md)）。

ポップオーバーは、絞り込みの条件や共有の設定のような、操作の一覧ではない補足の内容や小さなフォームを、開いたボタンの近くに出すときに使う。操作を並べるだけならメニューを、後ろの画面を止めて入力させるならダイアログを使う。

部品の決まりは、次のファイルに書く。

- [アコーディオン](./components/accordion.md)（`Accordion`）
- [ボタングループ](./components/button-group.md)（`ButtonGroup`）
- [メニュー](./components/menu.md)（`Menu`）
- [ポップオーバー](./components/popover.md)（`Popover`）
- [セグメントコントロール](./components/segmented-control.md)（`SegmentedControl`）
- [区切り線](./components/separator.md)（`Separator`）
- [タブ](./components/tabs.md)（`Tabs`）

## ダイアログ

部品の決まりは、次のファイルに書く。

- [コマンドパレット](./components/command-palette.md)（`CommandPalette`）
- [ダイアログ](./components/dialog.md)（`Dialog`、`ConfirmDialog`）
- [ドロワー](./components/drawer.md)（`Drawer`）

## ナビゲーション

メニュー、パンくずリスト、ヘッダー、画面の移動の決まりは [navigation.md](./navigation.md) に書く。

部品の決まりは、次の場所に書く。

- [パンくずリスト](./navigation.md#現在地と戻り先)（`Breadcrumb`）
- [ヘッダー](./components/sidebar.md#header-との使い分け)（`Header`）
- [メニューの項目とグループ](./components/nav-group.md)（`NavGroup`、`NavLink`）
- [サイドバー](./components/sidebar.md)（`Sidebar`）

## 表示

この見出しには、アバターのように、操作を持たず、人やものを示すだけの部品をまとめる。

部品の決まりは、次のファイルに書く。

- [アバター](./components/avatar.md)（`Avatar`）

## グラフ

グラフは、数値の推移や比較を見せるときに使う。描き方、色、軸、凡例、読み上げ、ツールチップの決まりは [chart.md](./chart.md) に書く。どのグラフも、名前と要点の説明を図の上に出し、「表で見る」で値の表に切り替えられる。

量を項目ごとに比べるときは棒グラフ（`BarChart`）、時間に沿った推移を見せるときは折れ線グラフ（`LineChart`）、推移とあわせて量や内訳の合計を見せるときはエリアチャート（`AreaChart`）、2つの値の関係を見せるときは散布図（`ScatterChart`）を使う。量と、それに関わる別の値の推移を1つの図で見比べるときは、複合チャート（`ComboChart`）を使う。

部品の決まりは、次のファイルに書く。

- [エリアチャート](./components/area-chart.md)（`AreaChart`）
- [棒リスト](./components/bar-list.md)（`BarList`）
- [グラフの部品](./components/chart.md)（`BarChart`、`LineChart`）
- [複合チャート](./components/combo-chart.md)（`ComboChart`）
- [ファネルチャート](./components/funnel-chart.md)（`FunnelChart`）
- [ヒートマップ](./components/heatmap-chart.md)（`HeatmapChart`）
- [レーダーチャート](./components/radar-chart.md)（`RadarChart`）
- [散布図](./components/scatter-chart.md)（`ScatterChart`）

## フォーカスを動かす部品の作り方

次の部品は、フォーカスの移動、閉じた後や項目を消した後のフォーカスの戻し方、キーボードの操作を部品の側で受け持つ。使う側が画面ごとにフォーカスを管理しなくても、[アクセシビリティ](./a11y.md)の決まりを守れるようにする。

どの部品も、RadixやBase UIのようなヘッドレスのライブラリを使わずに作る。ブラウザが持つ機能（`<dialog>`、Popover API）に任せられることは任せ、足りない分だけを自作する。原則の「Plain to build」に沿って標準のWeb技術だけで作り、配る部品の依存を増やさないためである。

各部品の作り方は、部品のファイルの「〜の作り方」の節に書く。

- [ダイアログの作り方](./components/dialog.md#ダイアログの作り方)（ドロワーも同じ作り方）
- [タブの作り方](./components/tabs.md#タブの作り方)
- [メニューの作り方](./components/menu.md#メニューの作り方)
- [ポップオーバーの作り方](./components/popover.md#ポップオーバーの作り方)
- [日付カレンダーの作り方](./components/calendar.md#日付カレンダーの作り方)
- [日付ピッカーの作り方](./components/date-picker.md#日付ピッカーの作り方)
- [タググループの作り方](./components/tag-group.md#タググループの作り方)
- [トークン入力の作り方](./components/token-input.md#トークン入力の作り方)
- [数値フィールドの作り方](./components/number-field.md#数値フィールドの作り方)
- [コマンドパレットの作り方](./components/command-palette.md#コマンドパレットの作り方)
- [設定モーダルの作り方](./components/settings-modal.md#設定モーダルの作り方)
- [通知センターの作り方](./components/notification-center.md#通知センターの作り方)
- [データテーブルの作り方](./components/data-table.md#データテーブルの作り方)
- [データグリッドの作り方](./components/data-grid.md#データグリッドの作り方)
- [予定のカレンダーの作り方](./components/calendar-view.md#予定のカレンダーの作り方)
- [コンポーザーパネルの作り方](./components/composer-panel.md#コンポーザーパネルの作り方)

## 一覧の操作

件数が多い一覧には、一覧の上に `ItemRange` で件数と範囲を、一覧の下に `Pagination` でページ送りを置く。決まりは [list.md](./list.md) の「件数が多い一覧」に書く。今のページは、どちらもURLのクエリから読んだ値を渡す。

部品の決まりは、次のファイルに書く。

- [件数と範囲](./components/item-range.md)（`ItemRange`）
- [ページ送り](./components/pagination.md)（`Pagination`）

## 表

部品の決まりは、次のファイルに書く。

- [データテーブル](./components/data-table.md)（`DataTable`）
- [データグリッド](./components/data-grid.md)（`DataGrid`）
- [表](./components/table.md)（`Table`）

## ブロック

この見出しには、部品を組み合わせた、画面の区画になる部品（ブロック）をまとめる（[#66](https://github.com/knk1313/plain-ui/issues/66)）。並べ方、余白、状態の出し方を、画面ごとに組み立てずにそろえる。ブロックも、部品と同じく `components/` から配る。

ブロックのうち、サイドバー（`Sidebar`）は「ナビゲーション」に、データテーブル（`DataTable`）とデータグリッド（`DataGrid`）は「表」に挙げる。役割の見出しのほうが探しやすく、同じ見出しのほかの部品と使い分けを比べるためである。

コンポーザー（`Composer`、`ComposerAttachments`、`ComposerPanel`）は、AIやチャットに送る文章の入力欄と、そのまわりの区画である。チャットのメッセージの並べ方と書き方は、[チャットのメッセージ](./components/chat-message.md)に書く。

部品の決まりは、次のファイルに書く。

- [認証カード](./components/auth-card.md)（`AuthCard`、`PasswordInput`）
- [予定のカレンダー](./components/calendar-view.md)（`CalendarView`）
- [コンポーザー](./components/composer.md)（`Composer`）
- [コンポーザーの添付ファイル](./components/composer-attachments.md)（`ComposerAttachments`）
- [コンポーザーパネル](./components/composer-panel.md)（`ComposerPanel`）
- [通知センター](./components/notification-center.md)（`NotificationCenter`）
- [質問フォーム](./components/question-form.md)（`QuestionForm`）
- [設定モーダル](./components/settings-modal.md)（`SettingsModal`、`SettingsSection`）
- [統計カード](./components/stat-card.md)（`StatCard`）
- [タスクリスト](./components/task-list.md)（`TaskList`、`TaskItem`）

## 禁止事項

### ボタンとリンクを取り違えない

決まり：`COMPONENTS-001`、検査：`review`

ページの移動にボタンを、操作の実行にリンクを使わない。

```tsx
// NG
<button onClick={() => router.push("/trash")}>ゴミ箱</button>
<Button variant="primary" onClick={() => router.push("/documents/new")}>ドキュメントを作成する</Button>
<a href="#" onClick={share}>ドキュメントを共有する</a>

// OK
<a href="/trash">ゴミ箱</a>
<button onClick={share}>ドキュメントを共有する</button>

// OK：ボタンの見た目でページへ移動するときは、LinkButton で置く
<LinkButton href="/documents/new" variant="primary">ドキュメントを作成する</LinkButton>
```

### 取得の失敗を空の状態として見せない

決まり：`COMPONENTS-011`、検査：`review`

取得に失敗したときに、「まだドキュメントがありません。」のような空の状態を見せない。エラーの状態として、もう一度読み込む手段を示す。

```tsx
// NG
{error || documents.length === 0 ? <p>まだドキュメントがありません。</p> : <DocumentList />}

// OK
{error ? (
  <ErrorState onRetry={retry} />
) : documents.length === 0 ? (
  <EmptyState message="まだドキュメントがありません。" actionLabel="ドキュメントを作成する" onAction={create} />
) : (
  <DocumentList />
)}
```

### フォーカスの管理のためにヘッドレスのライブラリを入れない

決まり：`COMPONENTS-021`、検査：なし（lint の予定）

ダイアログ、タブ、メニューのフォーカスの管理とキーボードの操作のために、RadixやBase UIのようなヘッドレスのライブラリを入れない。配る部品の依存が増える。ネイティブの機能に、足りない分の自作を足す。

```tsx
// NG
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

// OK
<button type="button" popoverTarget="document-menu" aria-haspopup="menu">…</button>
<div id="document-menu" popover="auto" role="menu">…</div>
```
