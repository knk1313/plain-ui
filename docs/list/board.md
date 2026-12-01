# かんばんのボード

## かんばんのボード

作業の進み（「未着手」「進行中」「確認待ち」「完了」）ごとに列を並べ、作業をカードで置くボードの決まりを書く。部品はなく、今ある部品（`Card`、`Menu`、`Badge`、`Avatar`）で組む。見本は、Storybookの `見本のページ/プロジェクトのボード`（`playground/screens/src/Board.tsx`）にある。

列は、左から作業の進む順に並べる。列ごとに見出し（`h2`）と件数を書き、カードは `ul` の中に1枚ずつ `li` で置く。列は本文の幅（コンテナクエリ）で、1列、2列、4列に変える。390pxの画面では列を縦に並べ、ボードを横にスクロールさせない（[layout/scroll.md](../layout/scroll.md) の LAYOUT-010）。

カードを別の列へ移す操作は、カードの「…」のメニュー（`Menu` の `icon`）を基本にする。メニューには、今の列のほかの列を「「進行中」に移す」の形で並べる。キーボード、読み上げ、指で操る端末の人は、このメニューで移す。

マウスでは、カードを別の列へドラッグしても移せるようにする。並べ替えのドラッグは作らない決まり（[components/task-list.md](../components/task-list.md) の「タスクリスト」）の例外である。列から列へ移すことは、ボードの主な操作で、マウスで見た位置へ運ぶほうが速いためである。ドラッグは、メニューの操作の近道として足し、ドラッグでしかできない操作は作らない（[a11y.md](../a11y.md) の A11Y-003）。

| 決めること | 決まり |
| --- | --- |
| 移せる所 | 別の列へ移すことだけ。列の中の並べ替えは、メニューでもドラッグでも作らない |
| 移した後の位置 | 移した先の列の末尾 |
| ドラッグできる端末 | マウスのような細かく指せる端末だけ。指で操る端末（`pointer: coarse`）では、カードの `draggable` を外し、「ドラッグしても移せます」の案内も出さない |
| カーソル | ドラッグできるカードは `cursor-grab`、つかんでいる間は `cursor-grabbing`（[interaction/states.md](../interaction/states.md) の INTERACTION-018） |
| ドラッグ中の見た目 | 運んでいるカードを `opacity-50` にする。落とせる列は、枠を `border-primary`、面を `bg-secondary` にする（ファイルアップロードの落とす場所と同じ）。枠の太さは変えない |
| 受け付けるドラッグ | ボードのカードだけ。ファイルや選んだ文字のドラッグには反応しない |
| 移したことの伝え方 | メニューでもドラッグでも、「「議事録を共有する」を「進行中」に移しました。」の文を、置いたままの読み上げの領域（`aria-live="polite"`）に入れる |
| フォーカス | メニューで移したときは、カードが別の列に描き直されて、押したメニューのボタンがなくなる。移したカードのメニューのボタンへ、フォーカスを移す（[a11y.md](../a11y.md) の A11Y-006 と同じ考え方） |

```tsx
<li
  draggable={!coarse}
  onDragStart={event => {
    event.dataTransfer.setData("text/plain", task.title);
    setDraggingId(task.id);
  }}
  className={cn(!coarse && "cursor-grab active:cursor-grabbing")}
>
  <Card>
    <p>{task.title}</p>
    <Menu label={`「${task.title}」の操作`} icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
      {otherColumns.map(column => (
        <MenuItem key={column.id} onClick={() => move(task.id, column.id)}>「{column.name}」に移す</MenuItem>
      ))}
    </Menu>
  </Card>
</li>

<div aria-live="polite" className="sr-only">{announcement}</div>
```

## 禁止事項

### かんばんのカードを、ドラッグだけで別の列へ移させない

決まり：`LIST-011`、検査：`review`

カードを別の列へ移す操作を、ドラッグだけにしない。キーボード、読み上げ、指で操る端末の人は、カードを移せない。カードの「…」のメニューに、移す先の列を並べる。

```tsx
// NG
<li draggable onDragStart={startDrag}>
  <Card>{task.title}</Card>
</li>

// OK
<li draggable onDragStart={startDrag}>
  <Card>
    {task.title}
    <Menu label={`「${task.title}」の操作`} icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
      <MenuItem onClick={() => move(task.id, "doing")}>「進行中」に移す</MenuItem>
      <MenuItem onClick={() => move(task.id, "done")}>「完了」に移す</MenuItem>
    </Menu>
  </Card>
</li>
```

### カードを移したことを、見た目だけで伝えない

決まり：`LIST-012`、検査：`review`

カードを別の列へ移したことを、カードの位置が変わる見た目だけで伝えない。読み上げを使う人には、移ったことも、どの列へ移ったかも伝わらない。ドラッグで移したときも、メニューで移したときも、読み上げの領域に、何をどの列へ移したかを書く。

```tsx
// NG
setTasks(list => moveTo(list, id, "doing"));

// OK
setTasks(list => moveTo(list, id, "doing"));
setAnnouncement(`「${task.title}」を「進行中」に移しました。`);
```
