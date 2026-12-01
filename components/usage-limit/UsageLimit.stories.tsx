import type { Meta, StoryObj } from "@storybook/react-vite";
import { UsageLimit } from "./UsageLimit.js";

// 戻る日時は、スクリーンショットで変わらないように決まった日時にする
const resetsAt = new Date(2026, 11, 8, 9, 0);

const meta = {
  title: "ブロック/UsageLimit",
  component: UsageLimit,
  args: { title: "今週の利用", remaining: 64, resetsAt },
  decorators: [Story => <div className="max-w-sm">{Story()}</div>],
} satisfies Meta<typeof UsageLimit>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "余裕あり" };

// 範囲は、色に加えて文字で示す
export const Levels: Story = {
  name: "少なめ、残りわずか、上限",
  render: () => (
    <div className="space-y-8">
      <UsageLimit title="今週の利用（少なめ）" remaining={22} resetsAt={resetsAt} />
      <UsageLimit title="今週の利用（残りわずか）" remaining={6} resetsAt={resetsAt} />
      <UsageLimit title="今週の利用（上限）" remaining={0} resetsAt={resetsAt} />
    </div>
  ),
};

// 回数のように単位のある量は、valueText に残りと上限を書く
export const WithValueText: Story = {
  name: "残りの量を文字で書く",
  args: { title: "今月の画像の生成", remaining: 120, max: 500, valueText: "残り 120回 / 500回" },
};
