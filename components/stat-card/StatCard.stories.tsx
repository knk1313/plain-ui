import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatCard } from "./StatCard.js";

const meta = {
  title: "ブロック/StatCard",
  component: StatCard,
  args: {
    label: "今月の問い合わせ",
    value: 1204,
    unit: "件",
    change: 128,
    comparison: "先月",
    trend: [820, 870, 940, 910, 1076, 1204],
    className: "max-w-xs",
  },
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Increase: Story = { name: "増えた" };

export const Decrease: Story = {
  name: "減った",
  args: { label: "未対応の問い合わせ", value: 36, change: -12, trend: [64, 58, 61, 52, 48, 36] },
};

export const Flat: Story = {
  name: "変わらない",
  args: { label: "担当者の数", value: 8, unit: "人", change: 0, trend: [6, 7, 8, 8, 8, 8] },
};

export const Rate: Story = {
  name: "率と、ポイントの差",
  args: { label: "1日以内の返信率", value: 92.5, unit: "%", change: 3.5, changeUnit: "ポイント", trend: [86, 88, 87, 89, 89, 92.5] },
};

export const MissingValues: Story = {
  name: "値のない期間がある",
  args: { label: "使っている容量", value: 12.8, unit: "GB", change: 1.6, trend: [8.2, 9.1, null, 10.4, 11.2, 12.8] },
};

export const ValueOnly: Story = {
  name: "数値だけ",
  args: { label: "ドキュメントの数", value: 12800, change: undefined, trend: undefined, unit: "件" },
};

export const NoValue: Story = {
  name: "値なし",
  args: { label: "今月の問い合わせ", value: null, change: null, trend: undefined },
};

// ダッシュボードでの並べ方。幅に合わせて段を変える
export const Grid: Story = {
  name: "並べたとき",
  render: () => (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <StatCard label="今月の問い合わせ" value={1204} unit="件" change={128} comparison="先月" trend={[820, 870, 940, 910, 1076, 1204]} />
      <StatCard label="未対応の問い合わせ" value={36} unit="件" change={-12} comparison="先月" trend={[64, 58, 61, 52, 48, 36]} />
      <StatCard label="1日以内の返信率" value={92.5} unit="%" change={3.5} changeUnit="ポイント" comparison="先月" trend={[86, 88, 87, 89, 89, 92.5]} />
    </div>
  ),
};
