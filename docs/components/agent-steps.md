# エージェントの進み

エージェントの進みは、AIのエージェントが進める作業の手順を、進める順に並べ、手順ごとに、済み、実行中、待ち、失敗を示す一覧である。`AgentSteps` の中に、`AgentStep` を1件ずつ置く。

利用者がチェックして済みにする一覧ではない。手順の状態はエージェントが進めるもので、利用者は押して変えない。利用者がチェックして完了を付けるやることの一覧には、[タスクリスト](./task-list.md)の `TaskList` を使う（COMPONENTS-118）。

| 示すもの | 部品 |
| --- | --- |
| 利用者が完了を付ける、やることの一覧 | `TaskList` |
| エージェントが進める作業の手順と、その状態 | `AgentSteps` |

手順の状態は、印と文字の両方で示す。色や印だけでは、色の見分けにくい人や、読み上げで使う人に伝わらないためである（COMPONENTS-117）。印は、名前の1行目の高さの枠（`h-lh`）に入れて、1行目に揃える（[layout/alignment.md](../layout/alignment.md) の「並びの揃え」）。

| `status` | 印 | 文字 |
| --- | --- | --- |
| `done` | 丸の中のチェック（`CircleCheckIcon`、`success-icon`） | 「済み」 |
| `running` | 回るスピナー（`Spinner`）。動きを減らす設定では止まる | 「実行中」。項目に `aria-current="step"` を付け、今の手順として読み上げる |
| `pending` | 点線の丸（`CircleDashedIcon`、`icon`） | 「待ち」 |
| `failed` | 丸の中の感嘆符（`CircleAlertIcon`、`danger-icon`）。`Banner` の danger と同じ形 | 「失敗」。文字も `danger-text` の色にする |

`detail` には、手順の結果（「5件のページを見つけた」）や、失敗の理由を書く。状態の文字に続けて、「失敗：ページを開けなかった。」のように出す。

手順が変わるたびに読み上げる領域は持たない。返答を待っていることは、メッセージの並びの末尾の `ReplyLoader` で伝える（[返答ローダー](./reply-loader.md)）。手順の状態は、利用者が一覧を読みに来たときに読める。

| props | 値 | 決まり |
| --- | --- | --- |
| `AgentSteps` の `aria-label`、`aria-labelledby` | 文字列 | 一覧の名前（「作業の手順」）。見出しがあれば `aria-labelledby` で指す |
| `AgentSteps` の `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `title` | 文字列 | 手順の名前。「関係するページを検索する」のように、何をするかを書く |
| `status` | `done`、`running`、`pending`、`failed` | 手順の状態 |
| `detail` | 文字列 | 手順の結果や、失敗の理由。省いたときは、状態の文字だけを出す |
| `AgentStep` の `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<AgentSteps aria-label="作業の手順">
  <AgentStep title="質問の意図を整理する" status="done" />
  <AgentStep title="関係するページを検索する" status="done" detail="5件のページを見つけた" />
  <AgentStep title="見つけたページを読む" status="running" />
  <AgentStep title="返答をまとめる" status="pending" />
</AgentSteps>
```

## エージェントの進みの作り方

順に意味があるので、一覧はネイティブの `ol` と `li` にする。押せる要素を持たないので、項目の間は `space-y-2` だけで離し、区切り線は引かない。

## 禁止事項

### 手順の状態を、印や色だけで示さない

決まり：`COMPONENTS-117`、検査：`review`

済みの手順を緑の印だけで、失敗した手順を赤い色だけで示さない。色の見分けにくい人や、読み上げで使う人に伝わらない。「済み」「失敗」のように、状態を文字で書く。

```tsx
// NG
<li><CircleCheckIcon className="size-4 text-success-icon" />検索する</li>

// OK：状態の文字を2行目に書く
<AgentStep title="検索する" status="done" />
```

### 利用者が完了を付ける一覧に、`AgentSteps` を使わない

決まり：`COMPONENTS-118`、検査：`review`

利用者がチェックして完了を付けるやることの一覧を、`AgentSteps` で作らない。また、エージェントが進める手順を、`TaskList` のチェックボックスで示さない。押して変えられるかどうかが、見た目と読み上げで食い違う。

```tsx
// NG：エージェントの手順を、押せるチェックボックスで示す
<TaskItem title="関係するページを検索する" completed onCompletedChange={() => {}} />

// OK
<AgentStep title="関係するページを検索する" status="done" />
```
