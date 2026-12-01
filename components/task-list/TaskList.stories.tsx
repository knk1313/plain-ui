import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { addDays } from "../../lib/date.js";
import { EmptyState } from "../empty-state/EmptyState.js";
import { TaskItem, TaskList, type TaskAssignee } from "./TaskList.js";

const meta = {
  title: "一覧の操作/TaskList",
  component: TaskList,
} satisfies Meta<typeof TaskList>;

export default meta;
type Story = StoryObj<typeof meta>;

interface Task {
  id: number;
  title: string;
  completed: boolean;
  due?: Date;
  assignee?: TaskAssignee;
}

// 期限切れと期限内を見せるため、期限はストーリーを開いた日から数える
const today = new Date();
const initialTasks: Task[] = [
  { id: 1, title: "週次の定例の議事録を共有する", completed: false, due: addDays(today, -2), assignee: { name: "近藤 優太" } },
  { id: 2, title: "デザインの決まりの見直しにコメントを返す", completed: false, due: addDays(today, 3), assignee: { name: "Yuta Kondo" } },
  { id: 3, title: "11月の請求書をフォルダに移す", completed: true, due: addDays(today, -5), assignee: { name: "佐藤 花子" } },
  { id: 4, title: "見積もりの控えを確かめる", completed: false },
];

// 完了は使う側で持ち、onCompletedChange で書き換える
function useTasks(tasks: Task[]) {
  const [items, setItems] = useState(tasks);
  const setCompleted = (id: number, completed: boolean) => setItems(list => list.map(t => (t.id === id ? { ...t, completed } : t)));
  return [items, setCompleted] as const;
}

export const Default: Story = {
  name: "完了、期限、担当",
  args: { children: null },
  render: function Render() {
    const [tasks, setCompleted] = useTasks(initialTasks);
    return (
      <TaskList aria-label="タスク">
        {tasks.map(t => (
          <TaskItem
            key={t.id}
            title={t.title}
            completed={t.completed}
            onCompletedChange={c => setCompleted(t.id, c)}
            due={t.due}
            assignee={t.assignee}
            onOpen={() => {}}
          />
        ))}
      </TaskList>
    );
  },
};

// 詳細を別のページで開くときは、名前をリンクにする（COMPONENTS-001）
export const WithLink: Story = {
  name: "詳細のページへのリンク",
  args: { children: null },
  render: function Render() {
    const [tasks, setCompleted] = useTasks(initialTasks.slice(0, 2));
    return (
      <TaskList aria-label="タスク">
        {tasks.map(t => (
          <TaskItem key={t.id} title={t.title} completed={t.completed} onCompletedChange={c => setCompleted(t.id, c)} due={t.due} href={`#/tasks/${t.id}`} />
        ))}
      </TaskList>
    );
  },
};

// 詳細を持たない項目は、名前を文字のままにする
export const Plain: Story = {
  name: "詳細なし",
  args: { children: null },
  render: function Render() {
    const [tasks, setCompleted] = useTasks([
      { id: 1, title: "会議室を予約する", completed: true },
      { id: 2, title: "資料を印刷する", completed: false },
    ]);
    return (
      <TaskList aria-label="今日のタスク">
        {tasks.map(t => (
          <TaskItem key={t.id} title={t.title} completed={t.completed} onCompletedChange={c => setCompleted(t.id, c)} />
        ))}
      </TaskList>
    );
  },
};

// 長い名前は折り返し、チェックボックスは1行目に揃えたまま
export const LongTitle: Story = {
  name: "長い名前",
  args: { children: null },
  render: function Render() {
    const [tasks, setCompleted] = useTasks([
      {
        id: 1,
        title: "2026年度の営業部の提案書と見積もりの控えを、チームの共有フォルダに移してから、関係する人に共有の設定を確かめてもらう",
        completed: false,
        due: addDays(today, -1),
        assignee: { name: "近藤 優太" },
      },
    ]);
    return (
      <div className="max-w-sm">
        <TaskList aria-label="タスク">
          {tasks.map(t => (
            <TaskItem key={t.id} {...t} onCompletedChange={c => setCompleted(t.id, c)} onOpen={() => {}} />
          ))}
        </TaskList>
      </div>
    );
  },
};

// 0件のときは、TaskList を置かずに空の状態を出す
export const Empty: Story = {
  name: "0件",
  args: { children: null },
  render: () => <EmptyState message="まだタスクがありません。" actionLabel="タスクを追加する" onAction={() => {}} />,
};
