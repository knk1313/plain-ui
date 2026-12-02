# タスクリスト

タスクリストは、やることを並べ、チェックボックスで完了を付ける一覧である。項目ごとに、完了、期限、担当を示す。

`TaskList` の中に、`TaskItem` を1件ずつ置く。項目は、左にチェックボックス（[チェックボックス](./checkbox.md)の `Checkbox`）、右にタスクの名前と、その下に完了・期限・担当の行を並べる。チェックボックスは、名前の1行目の高さの枠（`h-lh`）に入れて、1行目に揃える（[layout/alignment.md](../layout/alignment.md) の「並びの揃え」）。

完了は使う側で持つ。チェックボックスを押すと、`onCompletedChange` を次の値で呼ぶ。保存に失敗したときは、値を元に戻し、失敗を伝える（[interaction/result.md](../interaction/result.md)）。

完了と期限切れは、色や取り消し線だけで示さず、文字で書く（COMPONENTS-063）。

| 状態 | 2行目の書き方 |
| --- | --- |
| 完了 | 「完了」。チェックボックスにもチェックの印が付く。名前に取り消し線を引かず、名前の色も変えない |
| 期限が今日か、それより後 | 「期限：2026年12月5日」 |
| 期限が過ぎていて、完了していない | 「期限切れ：2026年11月28日」。文字に加えて `danger-text` の色にする |
| 完了していて、期限が過ぎている | 「期限：2026年11月28日」。完了したタスクは期限切れにしない |

日付は、[writing/date-and-number.md](../writing/date-and-number.md) の「日付、数値、単位」に従い、「2026年12月5日」と書く（`lib/date.ts` の `formatDate`）。期限は日付だけを見て、時刻は見ない。期限切れかどうかは、端末の今日の日付と比べる。

担当は、読み上げから外した小さなアバター（[アバター](./avatar.md)の `Avatar`、`size="sm"`）と、名前の文字で示す。読み上げでは「担当：山田 太郎」と読む。

詳細を開く操作は、タスクの名前に置く。チェックボックスと名前は、別々の押せる要素として並べ、項目の全体を押せる要素にしない（COMPONENTS-064）。詳細をドロワーやダイアログで開くなら `onOpen` を渡して名前をボタンに、別のページで開くなら `href` を渡して名前をリンクにする（[components/prohibitions.md](./prohibitions.md) の COMPONENTS-001）。名前は、一覧のリンクと同じく `interactive` の文字にし、下線と訪問済みの色は付けない（[color/state.md](../color/state.md) の COLOR-003）。押せる範囲は、見えない領域で上下に広げて44px以上にする。どちらも渡さないときは、名前を文字のままにする。

並べ替えのドラッグは作らない。並び順を変えるときは、[list/search.md](../list/search.md#並べ替え) の「並べ替え」のように、使う側が並び順の選択を置く。ただし、かんばんのボードで、カードを別の列へ移す操作は例外とし、メニューで移す操作を基本に、マウスのドラッグでも移せるようにする（[list/board.md](../list/board.md) の「かんばんのボード」）。列の中の並べ替えは、かんばんでも作らない。タスクが0件のときは、`TaskList` を置かず、`EmptyState` を置く。

| props | 値 | 決まり |
| --- | --- | --- |
| `TaskList` の `aria-label`、`aria-labelledby` | 文字列 | 一覧の名前。見出しがあれば `aria-labelledby` で指す |
| `TaskList` の `className` | 余白と幅のクラス | 外側の配置だけに使う |
| `title` | 文字列 | タスクの名前。チェックボックスの名前（「週次の定例の議事録を共有するを完了にする」）にも使う |
| `completed` | `true`、`false` | 完了したか |
| `onCompletedChange` | 関数 | チェックボックスを押したときに、次の値（`true` か `false`）で呼ぶ |
| `due` | `Date` | 期限の日。省いたときは、期限を書かない |
| `assignee` | `{ name, src? }` | 担当の人。省いたときは、担当を書かない |
| `onOpen` | 関数 | 名前を押したときに詳細を開く。名前をボタンにする。`href` とは一緒に渡せない |
| `href` | URL | 詳細のページ。名前をリンクにする。`onOpen` とは一緒に渡せない |
| `TaskItem` の `className` | 余白と幅のクラス | 外側の配置だけに使う |

```tsx
<h2 id="tasks-heading">今週のタスク</h2>
{tasks.length === 0 ? (
  <EmptyState message="まだタスクがありません。" actionLabel="タスクを追加する" onAction={add} />
) : (
  <TaskList aria-labelledby="tasks-heading">
    {tasks.map(task => (
      <TaskItem
        key={task.id}
        title={task.title}
        completed={task.completed}
        onCompletedChange={completed => setCompleted(task.id, completed)}
        due={task.due}
        assignee={task.assignee}
        onOpen={() => openDetail(task.id)}
      />
    ))}
  </TaskList>
)}
```

## タスクリストの作り方

一覧はネイティブの `ul` と `li` にし、項目の間を区切り線（`divide-y`）で分ける。チェックボックスと名前の押せる範囲は、見た目の外へ12pxずつ広がるため、項目の上下左右に16px（`p-4`）の余白を取り、隣の項目と入れ物の端に重ねない。チェックボックスと名前の間も16px（`gap-4`）あけ、押せる範囲どうしを重ねない。

## 禁止事項

### 完了と期限切れを、色や取り消し線だけで示さない

決まり：`COMPONENTS-063`、検査：`review`

完了したタスクを、名前の取り消し線や、薄い色だけで示さない。期限切れのタスクを、期限の日付の赤い色だけで示さない。色の見分けにくい人や、読み上げで使う人に伝わらない。「完了」「期限切れ」と文字で書く。

```tsx
// NG
<span className={completed ? "line-through text-muted-foreground" : ""}>{title}</span>
<span className={overdue ? "text-danger-text" : ""}>{formatDate(due)}</span>

// OK
<TaskItem title={title} completed={completed} onCompletedChange={setCompleted} due={due} />
// 2行目に「完了」「期限切れ：2026年11月28日」と書く
```

### 詳細を開く要素の中に、チェックボックスを入れない

決まり：`COMPONENTS-064`、検査：`review`

項目の全体をボタンやリンクにし、その中にチェックボックスを入れない。押せる要素の入れ子はHTMLとして正しくなく、チェックボックスを押したつもりで詳細が開いたり、読み上げで項目の名前と操作が混ざったりする。チェックボックスと、詳細を開く名前を、別々の要素として並べる。

```tsx
// NG
<li>
  <button type="button" onClick={open}>
    <Checkbox aria-label="週次の定例の議事録を共有するを完了にする" checked={completed} onChange={toggle} />
    週次の定例の議事録を共有する
  </button>
</li>

// OK
<TaskItem title="週次の定例の議事録を共有する" completed={completed} onCompletedChange={setCompleted} onOpen={open} />
```
