import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { CalendarView, type CalendarEvent, type CalendarViewMode } from "./CalendarView.js";

// 見本の予定（2026年12月）
const events: CalendarEvent[] = [
  { id: "1", title: "定例会議", start: new Date(2026, 11, 1, 10, 0), end: new Date(2026, 11, 1, 11, 0) },
  { id: "2", title: "設計レビュー", start: new Date(2026, 11, 3, 14, 0), end: new Date(2026, 11, 3, 15, 30) },
  { id: "3", title: "社外研修", start: new Date(2026, 11, 7), end: new Date(2026, 11, 9), allDay: true },
  { id: "4", title: "定例会議", start: new Date(2026, 11, 8, 10, 0), end: new Date(2026, 11, 8, 11, 0) },
  { id: "5", title: "契約書の確認", start: new Date(2026, 11, 8, 13, 0) },
  { id: "6", title: "採用面接", start: new Date(2026, 11, 8, 16, 0) },
  { id: "7", title: "四半期の振り返りと来期の計画を話し合う会", start: new Date(2026, 11, 15, 15, 0) },
  { id: "8", title: "年末の大掃除", start: new Date(2026, 11, 25), allDay: true },
];

const meta = {
  title: "ブロック/CalendarView",
  component: CalendarView,
  args: { view: "month", onViewChange: () => {}, date: new Date(2026, 11, 1), onDateChange: () => {}, events, onEventClick: () => {} },
  // 実際の画面では、表示の期間と日を使う側の状態（URLのクエリ）に持つ。予定を押したら、ダイアログで詳しい内容を開く
  render: function Render(args) {
    const [view, setView] = useState<CalendarViewMode>(args.view);
    const [date, setDate] = useState(args.date);
    return <CalendarView {...args} view={view} onViewChange={setView} date={date} onDateChange={setDate} />;
  },
} satisfies Meta<typeof CalendarView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Month: Story = { name: "月の表示" };

export const Week: Story = { name: "週の表示", args: { view: "week", date: new Date(2026, 11, 8) } };

export const MondayStart: Story = { name: "週の始まりを月曜にする", args: { weekStartsOn: 1 } };

// 予定を押せない、見るだけの形
export const ReadOnly: Story = { name: "予定を押せない", args: { onEventClick: undefined } };

export const Empty: Story = { name: "予定がない", args: { events: [] } };

// 「ほか◯件」を押すと、その日を含む週の表示に移る
export const ShowMore: Story = {
  name: "ほか◯件から週の表示に移る",
  play: async ({ canvas, userEvent }) => {
    // 狭い幅の一覧は隠れているので、表の中のボタンだけが名前で見つかる
    await userEvent.click(canvas.getByRole("button", { name: /ほか2件/ }));
  },
};

// 置き場所の幅が768px未満では、予定のある日だけを縦に並べる一覧にする
export const Narrow: Story = {
  name: "狭い幅（一覧）",
  decorators: [Story => <div className="max-w-sm"><Story /></div>],
};

export const NarrowWeek: Story = {
  name: "狭い幅の週（一覧）",
  args: { view: "week", date: new Date(2026, 11, 8) },
  decorators: [Story => <div className="max-w-sm"><Story /></div>],
};
