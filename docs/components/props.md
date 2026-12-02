# 共通のprops

見た目は、propsで選ぶ。propsは、どのコンポーネントでも同じ名前と値にし、増やしすぎない。`disabled`、`type`、`aria-*` のような標準の属性は、そのまま受け取る。

| props | 値 | 決まり |
| --- | --- | --- |
| `variant`（ボタン） | `primary`、`secondary`、`ghost`、`muted`、`danger` | 省いたときは `secondary`。`primary` は1つの画面やダイアログに1つだけ。`muted` は、表の並べ替えの見出しのような補助的な操作に使い、`ghost` と同じ面に `muted-foreground` の文字で描く。`danger` は、画面に置くときも確認ダイアログの中でも、`secondary` の面に `danger-text` の文字で描く |
| `variant`（バナー、バッジ） | `interactive`、`danger`、`success`、`warning`、`info`、`inactive`、`neutral` | 状態の色のくくりに合わせる。`neutral` は状態を示さないときに使う |
| `size`（ボタン） | `sm`、`md`、`lg`、`icon`、`icon-sm` | 見た目の高さは、`sm` が32px、`md` が44px、`lg` が48px。どの値でも、押せる範囲を44px以上にする。`sm` は、見た目の外に押せる範囲を広げて44pxにする。`icon` はアイコンだけのボタンに使い、`aria-label` を必ず付ける。`icon-sm` は、入力欄の中のように44pxの見た目が収まらない場所に置くアイコンだけのボタンに使う。見た目は32px四方にし、押せる範囲は見えない領域で44×44pxに広げる |
| `disabled`（ボタン） | `true`、`false` | 押せなくする。`aria-disabled` で描き、押せない理由を近くに書く（描き方と理由の結び方は [interaction/states.md](../interaction/states.md#状態の見た目) の押せない状態） |
| `pending`（ボタン） | `true`、`false` | 押した後の処理中を示す。`true` の間は、スピナーと `pendingLabel` を出し、`aria-busy` を付け、`disabled` と同じく `aria-disabled` で押せなくする。処理を持つボタンには、処理していない間も `false` を渡す。渡すと、2つの文言の長いほうで幅を保つ（[interaction/states.md](../interaction/states.md) の INTERACTION-014） |
| `pendingLabel`（ボタン） | 文字列 | 処理中の文言。「保存中」のように、何をしているかを書く。省いたときは「処理中」 |
| `className` | 余白と幅のクラス | `mt-4`、`w-full` のような外側の配置だけに使う。ただし、`Avatar`、`Calendar`、`CalendarView`、`SegmentedControl`、`Separator`、`Sidebar`、`Switch` は、余白のクラスだけを受け取る（部品のコードの説明と、部品のファイルの表で「余白のクラス」と書く）。色や角の丸みのような、部品の見た目は上書きしない（[prohibitions.md](./prohibitions.md#部品の見た目を-classname-で上書きしない) の COMPONENTS-130）。ただし、`Skeleton` の大きさ（`h-4 w-48` のような高さと幅）と、表のセルの揃えと折り返し（`text-center`、`whitespace-nowrap` など）は、`className` で渡してよい。部品どうしを組み合わせるときの表示の切り替え（`DataTable` が内側の `Select` に渡す `hidden @3xl:block` など、幅で出し分けるクラス）も、外側の配置の範囲として認める。部品の見た目は変えず、置く場所の幅で、出すかどうかだけを決めるためである。どちらも使う場所ごとに変わり、propsにすると数が増えすぎるためである。`DataGrid` に渡す枠の最大の高さ（`max-h-96` など）も認める。枠の中で縦にスクロールさせる、表で唯一の例外である（[data-grid.md](./data-grid.md)、[layout/scroll.md](../layout/scroll.md) の LAYOUT-016） |

```tsx
<Button variant="primary">保存する</Button>
<Button variant="danger">ゴミ箱に移動する</Button>
<Button variant="ghost" size="icon" aria-label="共有する"><ShareIcon aria-hidden="true" className="size-4" /></Button>
<Banner variant="warning">容量が残りわずかです。</Banner>
```
