# コンポーネント

このドキュメントでは、部品ごとの使い方と、通知や状態、表の見せ方を決める。

同じ役割のUIには、共通のコンポーネントを使う。見た目と操作の振る舞いをそろえ、画面ごとの違いは、必要な状態や文言で表す。

## 部品のドキュメントの置き場所

部品ごとの使い方、props、例、作り方、その部品の禁止事項は、`docs/components/<部品>.md` に1部品1ファイルで書く。ファイル名は、部品のディレクトリ（`components/<部品>/`）の名前と同じにする。このファイルは索引とし、役割ごとの短い説明と部品の一覧だけを置く。

部品をまたぐ決まりは、`docs/components/` の中の、部品のディレクトリと対にならない次のファイルに書く。

- [部品の使い分け](./components/choosing.md)：選ぶ部品の使い分けと、処理中の示し方の使い分け
- [共通のprops](./components/props.md)：見た目を選ぶ props の名前と値
- [フォーカスを動かす部品の作り方](./components/focus.md)：フォーカスを動かす部品の一覧と作り方
- [部品をまたぐ禁止事項](./components/prohibitions.md)：1つの部品に限らない禁止事項
- [チャットのメッセージ](./components/chat-message.md)：チャットのメッセージの並べ方と書き方。部品はなく、見本のチャットアプリの並びの決まりである

部品のファイルのない `Card` と `Label` の決まりは、この索引の本文（「まとめ方と切り替え」と「操作と入力」）に書く。ナビゲーションの部品（`Breadcrumb`、`Header`、`NavGroup`）の決まりは [navigation.md](./navigation.md) に書く。

### 部品のドキュメントを足すとき

1. `docs/components/<部品のディレクトリ名>.md` を作る（部品の構成と、この索引との結びつきは、`pnpm test` の `components/structure.test.tsx` が確かめる）。`# <部品の名前>` の見出しから始め、使い方、props の表、例、作り方（`## <部品の名前>の作り方`）、`## 禁止事項` の順に書く。ない節は省く
2. この索引の、ストーリーの `title` の分類と同じ見出しの一覧に、1行だけ足す。一覧はファイル名のアルファベット順に並べ、その順の位置に差し込む。末尾には足さない。並行するPRが同じ行を取り合わないようにするためである
3. その部品だけの禁止事項は、部品のファイルの `## 禁止事項` に書く。名前は `COMPONENTS-<番号>` にし、番号は `docs/components.md` と `docs/components/` を合わせた中で一番大きい番号の次にする（[rules.md](./rules.md)）。`pnpm check:docs` で、名前の行と重複を確かめる
4. 部品をまたぐ禁止事項だけを、[部品をまたぐ禁止事項](./components/prohibitions.md)の `## 禁止事項` に足す

### 部品のテストを足すとき

部品のテスト（`components/<部品>/<部品>.test.tsx`）は、次の4つの観点で書く。

| 観点 | 確かめること |
| --- | --- |
| 1. 見た目の値と役割 | `variant` と `size` のすべての値で描き、どの値でも `getByRole` で役割と名前から見つかる |
| 2. キーボード | Tab、Enter、Space、Esc、矢印キーで、ドキュメントに書いた操作ができる |
| 3. 状態の属性 | `aria-expanded`、`aria-selected`、`aria-current`、`aria-invalid`、`aria-disabled` のような状態の属性が、操作や props に合わせて切り替わる |
| 4. 組み合わせと端の値 | `disabled` と `pending` を一緒に渡す、項目が0件、長い文字のような組み合わせで、ドキュメントのとおりに振る舞う |

部品の種類ごとに、次の観点を必ず書く。2つ以上の種類に当てはまる部品は、当てはまるすべての観点を書く。

| 部品の種類 | 例 | 必ず書く観点 |
| --- | --- | --- |
| `variant` か `size` を持つ部品 | `Button`、`Badge`、`Banner` | 1を、すべての値の組み合わせで |
| 操作できる部品 | `Combobox`、`TreeView`、`Carousel` | 2と3 |
| 表示だけの部品 | `Skeleton`、`Spinner`、`Separator` | 1と、読み上げでの扱い（役割、`aria-hidden`、名前）。2と3は要らない |

4は、その部品のドキュメントが振る舞いを決めているとき（「0件なら出さない」「長い文字は末尾を省く」など）に書く。ドキュメントに書いていない振る舞いは、テストで決めない。クラスの名前は、`variant` と `size` の見た目と、ドキュメントに書いた見た目（押せる範囲の44pxなど）だけを確かめる。

見た目を選ぶ表（`variants`、`sizes`、`itemVariants`、`surfaces` の名前の `Record`）のどの値もテストで描いているかは、`pnpm test` の `components/structure.test.tsx` が確かめる。ほかの部品の表を借りる部品（`LinkButton`、`CloseButton`）は確かめないので、テストで値を並べる。

jsdom では、`fireEvent.click` が、`disabled` のチェックボックスでも `onChange` を呼ぶ。このような、ブラウザーと振る舞いの違うところでは、属性（`disabled`、`aria-disabled`）だけを確かめる。

## 操作と入力

ボタンは操作の実行に、リンクはページの移動に使う。1つの画面やダイアログで最も重要な操作を1つ決め、主要なボタン（`bg-primary`）で示す。

入力欄には、関連付けたラベルを付ける。入力のエラーは、その入力欄のすぐ下に出し、どう直せばよいかを書く。入力を確かめる時機、エラーを消す時機、送信したときのエラーのまとめ、送信中と送信後の振る舞い、プレースホルダと初期値と補足の説明の使い分けは [form.md](./form.md) に書く。

必須の項目は、ラベルの後ろに「（必須）」と書いて示す（`Label` と `Field` の `required`）。`*` のような記号だけで示さない。すべての項目が必須のフォームでは、「すべての項目が必須です。」とフォームの先頭に書き、項目ごとには付けない。

オンとオフの切り替えは、押した時点で反映するかどうかで、スイッチとチェックボックスを使い分ける。通知の設定のように、押した時点で反映し、保存のボタンが要らない切り替えには、スイッチを使う。フォームの中で、保存のボタンを押すまで反映しない選択と、一覧の行を選ぶことには、チェックボックスを使う。

アイコンは、文字と組み合わせる。ただし、「閉じる」「メニューを開く」のような、アイコンだけで操作が伝わるボタンは、アイコンだけのボタン（`size="icon"`）にしてよい。アイコンだけのボタンには、`aria-label` で名前を付ける。

部品の決まりは、次のファイルに書く。

- [ボタン](./components/button.md)（`Button`）
- [日付カレンダー](./components/calendar.md)（`Calendar`）
- [チェックボックス](./components/checkbox.md)（`Checkbox`）
- [チップ](./components/chip.md)（`Chip`）
- [閉じるボタン](./components/close-button.md)（`CloseButton`）
- [カラーピッカー](./components/color-picker.md)（`ColorPicker`）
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
- [ツリービュー](./components/tree-view.md)（`TreeView`）
- [保存していない変更の確認](./form/unsaved-changes.md)（`useUnsavedChanges`）。部品ではなくフック

### 選ぶ部品の使い分け

選択肢の数や反映する時機で部品を選ぶ決まりは、[部品の使い分け](./components/choosing.md)に書く。

### props

見た目を選ぶ props の決まりは、[共通のprops](./components/props.md)に書く。

## 通知と状態

通知と状態は、次のコンポーネントで示す。入力のエラーと、対応が必要な通知は、利用者が確かめられる位置に残す。

部品の決まりは、次のファイルに書く。

- [バッジ](./components/badge.md)（`Badge`）
- [バナー](./components/banner.md)（`Banner`）
- [空の状態](./components/empty-state.md)（`EmptyState`）
- [エラーの状態](./components/error-state.md)（`ErrorState`）
- [エラーのまとめ](./components/error-summary.md)（`ErrorSummary`）
- [画像の生成のエラー](./components/image-error.md)（`ImageError`）
- [画像ローダー](./components/image-loader.md)（`ImageLoader`）
- [メーター](./components/meter.md)（`Meter`）
- [通知](./components/notification.md)（`Notification`）
- [プログレス](./components/progress.md)（`Progress`）
- [返答ローダー](./components/reply-loader.md)（`ReplyLoader`）
- [スケルトン](./components/skeleton.md)（`Skeleton`）
- [スピナー](./components/spinner.md)（`Spinner`）
- [トースト](./components/toast.md)（`Toast`）

### 処理中の示し方の使い分け

処理中の示し方の決まりは、[部品の使い分け](./components/choosing.md)に書く。

## まとめ方と切り替え

カードは、関連する情報や操作を1つにまとめる面として使う。ふだんの面の境目は、枠線か余白で示す。

タブは、「コメント」「履歴」のように、同じ対象の表示する内容を切り替えるときに使う。開き直しや共有のときに同じ内容を開けるように、選択中のタブはURLで復元できるようにする。タブの名前とパネルの見出しが同じなら、見出しは省く。

アコーディオンは、よくある質問や詳しい設定のように、全体を見渡してから一部だけを読む項目を、縦に並べて畳むときに使う。タブとは、1つだけを見せて切り替えるか、並べたまま開くかで使い分ける。区画を切り替えて1つだけ見せ、選んだものをURLで復元したいならタブにする。項目の名前を並べて全体を見せ、いくつかを同時に開いて見比べたいとき、狭い幅で横に並べられないときはアコーディオンにする。すべての人が読む大事な情報は、畳まずに本文に書く。

同じデータの見せ方の切り替え（表と一覧など）には、セグメントコントロールを使う。中身ごと替わる区画の切り替えには、タブを使う。フォームで送る値を選ぶときは、ラジオボタンを使う。

メニューは、関連する操作が2つ以上あるときに使う。操作が1つなら、直接押せるボタンを置く。削除のような破壊的な操作は、ほかの項目と区切って末尾に置く。

ボタングループは、「縮小する」と「拡大する」のような、同じ対象に対する関係の深い操作を、くっつけて1つのまとまりに見せるときに使う。押すたびに操作を実行するボタンの並びであり、選んだ状態を残さない。選んだ1つを残して見せ方を切り替えるなら、ボタングループではなくセグメントコントロールを使う。関係の薄い操作は、くっつけずに `gap-2` で離して並べる（[余白](./spacing/placement.md#並べたボタンの間)の「並べたボタンの間」）。

区切り線は、余白だけでは区画や項目の境目が分からないときに引く。余白で足りるときは、線を引かない（[余白](./spacing.md)）。

ポップオーバーは、絞り込みの条件や共有の設定のような、操作の一覧ではない補足の内容や小さなフォームを、開いたボタンの近くに出すときに使う。操作を並べるだけならメニューを、後ろの画面を止めて入力させるならダイアログを使う。

部品の決まりは、次のファイルに書く。

- [アコーディオン](./components/accordion.md)（`Accordion`）
- [ボタングループ](./components/button-group.md)（`ButtonGroup`）
- [文字と操作の行](./components/action-row.md)（`ActionRow`）
- [カルーセル](./components/carousel.md)（`Carousel`）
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

- [パンくずリスト](./navigation/location.md)（`Breadcrumb`）
- [ヘッダー](./components/sidebar.md#header-との使い分け)（`Header`）。props と `Sidebar` との使い分けはサイドバーのファイルに、ヘッダーに置くものの決まりは [navigation/header-and-transition.md](./navigation/header-and-transition.md) に書く
- [メニューの項目とグループ](./components/nav-group.md)（`NavGroup`、`NavLink`）
- [サイドバー](./components/sidebar.md)（`Sidebar`）

## 表示

この見出しには、アバターのように、操作を持たず、人やものを示すだけの部品をまとめる。

部品の決まりは、次のファイルに書く。

- [アバター](./components/avatar.md)（`Avatar`）

## グラフ

グラフは、数値の推移や比較を見せるときに使う。描き方、色、軸、凡例、読み上げ、ツールチップの決まりは [chart.md](./chart.md) に書く。どのグラフも、名前と要点の説明を図の上に出し、「表で見る」で値の表に切り替えられる。

量を項目ごとに比べるときは棒グラフ（`BarChart`）、時間に沿った推移を見せるときは折れ線グラフ（`LineChart`）、推移とあわせて量や内訳の合計を見せるときはエリアチャート（`AreaChart`）、2つの値の関係を見せるときは散布図（`ScatterChart`）を使う。項目ごとの開始から終了への変化は、ダンベルチャート（`DumbbellChart`）、基準値に対する正負の大きさは `BarChart` の `diverging` で見せる。量と、それに関わる別の値の推移を1つの図で見比べるときは、複合チャート（`ComboChart`）を使う。目標に対する割合や範囲の中の今の値は円形の進み（`RadialChart`。半円でゲージ）、1つの全体の中の割合は段階の横棒（`StackedBar`）、量の流れと分かれ方はサンキー図（`SankeyChart`）、日ごとの量の偏りは貢献の記録（`ContributionChart`）で見せる。

部品の決まりは、次のファイルに書く。

- [エリアチャート](./components/area-chart.md)（`AreaChart`）
- [棒リスト](./components/bar-list.md)（`BarList`）
- [グラフの部品](./components/chart.md)（`BarChart`、`LineChart`）
- [複合チャート](./components/combo-chart.md)（`ComboChart`）
- [貢献の記録](./components/contribution-chart.md)（`ContributionChart`）
- [ダンベルチャート](./components/dumbbell-chart.md)（`DumbbellChart`）
- [ファネルチャート](./components/funnel-chart.md)（`FunnelChart`）
- [ヒートマップ](./components/heatmap-chart.md)（`HeatmapChart`）
- [レーダーチャート](./components/radar-chart.md)（`RadarChart`）
- [円形の進み](./components/radial-chart.md)（`RadialChart`。`shape="half"` でゲージ）
- [サンキー図](./components/sankey-chart.md)（`SankeyChart`）
- [散布図](./components/scatter-chart.md)（`ScatterChart`）
- [段階の横棒](./components/stacked-bar.md)（`StackedBar`）

## フォーカスを動かす部品の作り方

フォーカスを動かす部品の一覧と作り方は、[フォーカスを動かす部品の作り方](./components/focus.md)に書く。

## 一覧の操作

件数が多い一覧には、一覧の上に `ItemRange` で件数と範囲を、一覧の下に `Pagination` でページ送りを置く。決まりは [list/paging.md](./list/paging.md#件数が多い一覧) の「件数が多い一覧」に書く。今のページは、どちらもURLのクエリから読んだ値を渡す。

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

コンポーザー（`Composer`、`ComposerAttachments`、`ComposerPanel`）とプロンプトボックス（`PromptBox`）は、AIに送る文章の入力欄と、そのまわりの区画である。

部品の決まりは、次のファイルに書く。

- [エージェントを作るフォーム](./components/agent-form.md)（`AgentForm`）
- [エージェントの進み](./components/agent-steps.md)（`AgentSteps`、`AgentStep`）
- [エージェントの考え](./components/agent-thinking.md)（`AgentThinking`）
- [認証カード](./components/auth-card.md)（`AuthCard`、`PasswordInput`）
- [予定のカレンダー](./components/calendar-view.md)（`CalendarView`）
- [コンポーザー](./components/composer.md)（`Composer`）
- [コンポーザーの添付ファイル](./components/composer-attachments.md)（`ComposerAttachments`）
- [コンポーザーパネル](./components/composer-panel.md)（`ComposerPanel`）
- [差分のレビュー](./components/diff-review.md)（`DiffReview`）
- [抽出結果のレビュー](./components/extraction-review.md)（`ExtractionReview`）
- [モデルと推論強度](./components/model-effort.md)（`ModelEffort`）
- [通知センター](./components/notification-center.md)（`NotificationCenter`）
- [プロンプトボックス](./components/prompt-box.md)（`PromptBox`）
- [巻き戻し](./components/rewind.md)（`Rewind`）
- [実行のウォーターフォール](./components/run-waterfall.md)（`RunWaterfall`）
- [質問フォーム](./components/question-form.md)（`QuestionForm`）
- [設定モーダル](./components/settings-modal.md)（`SettingsModal`、`SettingsSection`）
- [統計カード](./components/stat-card.md)（`StatCard`）
- [タスクリスト](./components/task-list.md)（`TaskList`、`TaskItem`）
- [使える量の上限](./components/usage-limit.md)（`UsageLimit`）
- [ウェブ検索の結果](./components/web-search-results.md)（`WebSearchResults`）

## 禁止事項

部品をまたぐ禁止事項は、[部品をまたぐ禁止事項](./components/prohibitions.md)に書く。
