"use client";

import { useEffect, useId, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { compareDays, formatDate, startOfDay } from "../../lib/date.js";
import { Avatar } from "../avatar/Avatar.js";
import { Checkbox } from "../checkbox/Checkbox.js";

export interface TaskListProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
  /** 項目（TaskItem）を並べる。0件のときは TaskList を置かず、EmptyState を置く */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// タスクの一覧。項目の間を区切り線で分けた、ネイティブの ul にする
export function TaskList({ children, className, ...props }: TaskListProps) {
  return (
    <ul className={cn("divide-y border-y", className)} {...props}>
      {children}
    </ul>
  );
}

/** 担当の人 */
export interface TaskAssignee {
  /** 人の名前。アバターの頭文字と、隣に書く名前になる */
  name: string;
  /** アバターの画像のURL。省いたときは名前の頭文字を出す */
  src?: string;
}

interface TaskItemBaseProps {
  /** タスクの名前。チェックボックスの名前（「〜を完了にする」）にも使う */
  title: string;
  /** 完了したか */
  completed: boolean;
  /** チェックボックスを押したときに、次の値で呼ぶ。完了は使う側で持つ */
  onCompletedChange: (completed: boolean) => void;
  /** 期限の日。時刻は見ない。過ぎていて完了していなければ「期限切れ」と書く */
  due?: Date;
  /** 担当の人。アバターと名前を並べる */
  assignee?: TaskAssignee;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

interface TaskItemOpenProps extends TaskItemBaseProps {
  /** 名前を押したときに、詳細を開く（ドロワーやダイアログ）。名前をボタンにする */
  onOpen: () => void;
  href?: never;
}

interface TaskItemLinkProps extends TaskItemBaseProps {
  /** 詳細のページのURL。名前をリンクにする */
  href: string;
  onOpen?: never;
}

interface TaskItemPlainProps extends TaskItemBaseProps {
  onOpen?: never;
  href?: never;
}

export type TaskItemProps = TaskItemOpenProps | TaskItemLinkProps | TaskItemPlainProps;

// 名前を押せる要素にするときの見た目。一覧のリンクと同じく interactive の文字にし、下線と訪問済みの色は付けない（docs/color/state.md の COLOR-003）。
// 押せる範囲は、見えない領域で上下に12px広げて、1行の名前でも44px以上にする（docs/layout/hit-area.md）
const openClassName =
  "relative rounded-sm text-left text-interactive-text outline-none after:absolute after:inset-x-0 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-ring";

// タスクの1項目。左にチェックボックス、右に名前と、完了・期限・担当の行を置く。
// チェックボックスと、詳細を開く名前は、別々の押せる要素として並べ、入れ子にしない（docs/components/task-list.md の COMPONENTS-064）
export function TaskItem({ title, completed, onCompletedChange, due, assignee, onOpen, href, className }: TaskItemProps) {
  const titleId = useId();
  // 期限切れは、完了していないタスクで、期限の日が今日より前のときだけ
  const overdue = due !== undefined && !completed && compareDays(due, startOfDay(new Date())) < 0;
  const hasMeta = completed || due !== undefined || assignee !== undefined;

  // 名前のない項目を1回だけ知らせる（チェックボックスの名前も空になるため）
  const untitled = !title.trim();
  useEffect(() => {
    if (untitled) console.warn("TaskItem: title にタスクの名前を渡す");
  }, [untitled]);

  const name = href ? (
    <a id={titleId} href={href} className={openClassName}>
      {title}
    </a>
  ) : onOpen ? (
    <button id={titleId} type="button" onClick={onOpen} className={openClassName}>
      {title}
    </button>
  ) : (
    <span id={titleId}>{title}</span>
  );

  return (
    // チェックボックスと名前の押せる範囲は、箱と1行目の外へ12pxずつ広がる。項目の上下左右に16pxの余白を取り、隣の項目と入れ物の端に重ねない
    <li className={cn("flex items-start gap-4 p-4 text-sm leading-relaxed", className)}>
      {/* チェックボックスは、名前の1行目の高さの枠（h-lh）に入れて、1行目に揃える（docs/layout/alignment.md の並びの揃え） */}
      <span className="flex h-lh items-center">
        <Checkbox aria-label={`${title}を完了にする`} checked={completed} onChange={e => onCompletedChange(e.target.checked)} />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="break-words">{name}</p>
        {hasMeta && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            {/* 完了は、チェックの印に加えて文字でも書く。取り消し線や色だけで示さない（COMPONENTS-063） */}
            {completed && <span>完了</span>}
            {due !== undefined &&
              (overdue ? (
                // 期限切れは、色に加えて文字で書く（COMPONENTS-063）
                <span className="text-danger-text">期限切れ：{formatDate(due)}</span>
              ) : (
                <span>期限：{formatDate(due)}</span>
              ))}
            {assignee && (
              <span className="flex items-center gap-2">
                {/* 隣に名前を書くので、アバターは読み上げから外す */}
                <Avatar name={assignee.name} src={assignee.src} size="sm" decorative />
                <span className="text-trim">
                  <span className="sr-only">担当：</span>
                  {assignee.name}
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
