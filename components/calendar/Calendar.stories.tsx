import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Calendar } from "./Calendar.js";
import { formatDate } from "../../lib/date.js";

const meta = {
  title: "操作と入力/Calendar",
  component: Calendar,
  args: { value: new Date(2026, 10, 24), onChange: () => {}, "aria-label": "公開日" },
  // 選択を状態で持ち、押した日を選べるようにする
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <Calendar {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "日を選んだ状態" };

export const Empty: Story = { name: "まだ選んでいない", args: { value: null } };

export const MondayStart: Story = { name: "週の始まりを月曜にする", args: { weekStartsOn: 1 } };

// 選べる範囲は、カレンダーの近くの補足の説明でも伝える
export const Range: Story = {
  name: "選べる範囲がある",
  args: { value: new Date(2026, 10, 18), min: new Date(2026, 10, 10), max: new Date(2026, 10, 25) },
};

// 見出しとラベルで結び、選んだ日を下に書く形
export const WithLabel: Story = {
  name: "見出しと組み合わせる",
  render: function Render() {
    const [value, setValue] = useState<Date | null>(new Date(2026, 10, 24));
    return (
      <div className="space-y-2">
        <p id="publish-date" className="text-sm font-medium text-foreground">
          公開日
        </p>
        <Calendar aria-labelledby="publish-date" value={value} onChange={setValue} />
        <p className="text-sm text-muted-foreground">{value ? `${formatDate(value)}に公開します。` : "公開日を選択してください。"}</p>
      </div>
    );
  },
};
