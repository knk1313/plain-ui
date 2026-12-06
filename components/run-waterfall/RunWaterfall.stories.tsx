import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { RunWaterfall, type RunStep, type RunWaterfallProps } from "./RunWaterfall.js";

const log = (text: string) => <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs">{text}</pre>;

const steps: RunStep[] = [
  { id: "plan", label: "進め方を考える", kind: "reasoning", start: 0, duration: 2400, status: "completed" },
  { id: "search", label: "関係するファイルを探す", kind: "tool", start: 2400, duration: 3100, status: "completed", detail: log("grep -rn \"refund\" src/\n12 件が見つかった") },
  { id: "read-a", label: "refunds.ts を読む", kind: "tool", start: 5500, duration: 900, status: "completed", parentId: "search" },
  { id: "read-b", label: "approval.ts を読む", kind: "tool", start: 5500, duration: 1200, status: "completed", parentId: "search" },
  { id: "wait", label: "承認を待つ", kind: "wait", start: 6700, duration: 4200, status: "completed" },
  { id: "test", label: "テストを走らせる", kind: "tool", start: 10900, duration: 5200, status: "failed", detail: log("FAIL refunds.test.ts\n  expected 150, received 45") },
  { id: "fix", label: "直して、もう一度走らせる", kind: "tool", start: 16100, duration: 3000, status: "running" },
];

const meta = {
  title: "ブロック/RunWaterfall",
  component: RunWaterfall,
  args: { steps, onSelect: () => {} },
  decorators: [Story => <div className="max-w-3xl"><Story /></div>],
} satisfies Meta<typeof RunWaterfall>;

export default meta;
type Story = StoryObj<typeof meta>;

function Waterfall(args: RunWaterfallProps) {
  const [selectedId, setSelectedId] = useState(args.selectedId);
  return <RunWaterfall {...args} selectedId={selectedId} onSelect={setSelectedId} />;
}

export const Default: Story = { name: "実行中", render: args => <Waterfall {...args} /> };
export const Selected: Story = { name: "詳細を開いた", args: { selectedId: "test" }, render: args => <Waterfall {...args} /> };
export const Cancelled: Story = {
  name: "中止した",
  args: { steps: [...steps.slice(0, 5), { id: "test", label: "テストを走らせる", kind: "tool", start: 10900, duration: 1500, status: "cancelled" }] },
  render: args => <Waterfall {...args} />,
};
export const Empty: Story = { name: "記録がない", args: { steps: [] } };
