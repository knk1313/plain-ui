import { useEffect, useRef, useState, type DragEvent } from "react";
import { EllipsisIcon } from "lucide-react";
import { Avatar, Badge, Card, Menu, MenuItem } from "../../../components/index.js";
import { formatDate } from "../../../lib/date.js";
import { cn } from "../../../lib/cn.js";
import { columns, initialBoardTasks, type BoardTask, type ColumnId } from "./data.js";

// プロジェクトのボード（かんばん）。カードを別の列へ移す操作は、カードの「…」のメニューを基本にし、
// マウスではカードを別の列へドラッグしても移せる（docs/list/board.md の「かんばんのボード」）。
// 列の中の並べ替えは作らない。移したカードは、移した先の列の末尾に置く

const columnName = (id: ColumnId) => columns.find(column => column.id === id)?.name ?? id;

// 指で操る端末（pointer: coarse）か。指で操る端末では、カードをドラッグできるようにしない（メニューで移す）
function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const query = matchMedia("(pointer: coarse)");
    const update = () => setCoarse(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return coarse;
}

interface CardProps {
  task: BoardTask;
  draggable: boolean;
  dragging: boolean;
  onMove: (to: ColumnId) => void;
  onDragStart: (event: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
}

function TaskCard({ task, draggable, dragging, onMove, onDragStart, onDragEnd }: CardProps) {
  return (
    <li
      data-task-id={task.id}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      // つかめることをカーソルで示す（INTERACTION-018）。ドラッグ中のカードは薄くして、どれを運んでいるかを示す
      className={cn(draggable && "cursor-grab active:cursor-grabbing", dragging && "opacity-50")}
    >
      <Card className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 break-words font-medium leading-normal">{task.title}</p>
          {/* 44px のボタンを、題の1行目の高さの枠の中央に置き、1行目にそろえる（docs/layout/alignment.md の「並びの揃え」） */}
          <div className="flex h-lh shrink-0 items-center">
            <Menu label={`「${task.title}」の操作`} icon={<EllipsisIcon aria-hidden="true" className="size-4" />}>
              {columns
                .filter(column => column.id !== task.column)
                .map(column => (
                  <MenuItem key={column.id} onClick={() => onMove(column.id)}>
                    「{column.name}」に移す
                  </MenuItem>
                ))}
            </Menu>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <Badge variant="neutral">{task.kind}</Badge>
          <span>期限：{formatDate(task.due)}</span>
        </div>
        <p className="flex items-center gap-2 text-sm">
          <Avatar name={task.assignee} size="sm" decorative />
          <span>
            <span className="sr-only">担当：</span>
            {task.assignee}
          </span>
        </p>
      </Card>
    </li>
  );
}

export interface BoardProps {
  /** 最初のカード。省くと見本のデータ（data.ts）を使う */
  initial?: BoardTask[];
}

export function Board({ initial = initialBoardTasks }: BoardProps) {
  const [tasks, setTasks] = useState(initial);
  // 移したことの読み上げ。ドラッグで移したときも、メニューで移したときも、同じ文で伝える
  const [announcement, setAnnouncement] = useState("");
  // ドラッグしているカードと、その上にあるドロップ先の列
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<ColumnId | null>(null);
  // メニューで移した後に、移した先のカードのメニューのボタンへフォーカスを移す
  const focusId = useRef<string | null>(null);
  const coarse = useCoarsePointer();

  useEffect(() => {
    if (!focusId.current) return;
    const id = focusId.current;
    focusId.current = null;
    document.querySelector<HTMLElement>(`[data-task-id="${id}"] [aria-haspopup="menu"]`)?.focus();
  }, [tasks]);

  function move(id: string, to: ColumnId, { focus }: { focus: boolean }) {
    const task = tasks.find(item => item.id === id);
    if (!task || task.column === to) return;
    // 移したカードは、移した先の列の末尾に置く
    setTasks(list => [...list.filter(item => item.id !== id), { ...task, column: to }]);
    setAnnouncement(`「${task.title}」を「${columnName(to)}」に移しました。`);
    // カードは別の列の中に描き直されるので、押したメニューのボタンはなくなる。移したカードへフォーカスを追いかける
    if (focus) focusId.current = id;
  }

  function endDrag() {
    setDraggingId(null);
    setOverColumn(null);
  }

  function handleDragOver(event: DragEvent<HTMLElement>, column: ColumnId) {
    // ボードのカードのドラッグだけを受け付ける。ファイルや選んだ文字のドラッグには反応しない
    if (!draggingId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overColumn !== column) setOverColumn(column);
  }

  function handleDragLeave(event: DragEvent<HTMLElement>) {
    // 列の中の子の要素へ移っただけのときは、列から出たことにしない
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setOverColumn(null);
  }

  function handleDrop(event: DragEvent<HTMLElement>, column: ColumnId) {
    if (!draggingId) return;
    event.preventDefault();
    move(draggingId, column, { focus: false });
    endDrag();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">プロジェクトのボード</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          カードの「…」のメニューから、別の列へ移せます。<span className="pointer-coarse:hidden">マウスでは、カードを別の列へドラッグしても移せます。</span>
        </p>
      </div>
      {/* 列は、本文の幅（コンテナクエリ）で、1列、2列、4列に変える。390px の画面では縦に並べ、横にはみ出させない */}
      <div className="grid items-start gap-4 @2xl:grid-cols-2 @4xl:grid-cols-4">
        {columns.map(column => {
          const items = tasks.filter(task => task.column === column.id);
          const headingId = `column-${column.id}`;
          return (
            <section
              key={column.id}
              aria-labelledby={headingId}
              data-column={column.id}
              onDragOver={event => handleDragOver(event, column.id)}
              onDragLeave={handleDragLeave}
              onDrop={event => handleDrop(event, column.id)}
              // ドロップ先の列は、枠と面の色で示す（FileUpload のドラッグして落とす場所と同じ）。枠の太さは変えない
              className={cn("space-y-4 rounded-lg border p-4", overColumn === column.id && "border-primary bg-secondary")}
            >
              <h2 id={headingId} className="flex items-baseline gap-2 font-medium leading-normal">
                {column.name}
                <span className="text-sm font-normal text-muted-foreground">{items.length}件</span>
              </h2>
              {items.length === 0 ? (
                <p className="text-sm leading-relaxed text-muted-foreground">この列のカードはありません。</p>
              ) : (
                <ul aria-labelledby={headingId} className="space-y-2">
                  {items.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      draggable={!coarse}
                      dragging={draggingId === task.id}
                      onMove={to => move(task.id, to, { focus: true })}
                      onDragStart={event => {
                        // Firefox は、データを入れないとドラッグを始めない
                        event.dataTransfer.setData("text/plain", task.title);
                        event.dataTransfer.effectAllowed = "move";
                        setDraggingId(task.id);
                      }}
                      onDragEnd={endDrag}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {/* 移したことを、一度だけ polite で読ませる。文がないときも、読み上げの領域として置いておく */}
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
