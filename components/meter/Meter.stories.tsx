import type { Meta, StoryObj } from "@storybook/react-vite";
import { Label } from "../label/Label.js";
import { Meter } from "./Meter.js";

const meta = {
  title: "通知と状態/Meter",
  component: Meter,
  args: { value: 62, "aria-label": "今月の点数" },
  decorators: [Story => <div className="w-80">{Story()}</div>],
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "範囲なし" };

// 容量は、少ないほど良い。optimum を low より小さくする
const storage = { max: 50, low: 35, high: 45, optimum: 0, levelLabels: { good: "空きあり", fair: "残りわずか", poor: "ほぼ満杯" } };

export const Levels: Story = {
  name: "良い・注意・悪いの範囲",
  render: () => (
    <div className="space-y-4">
      <Meter {...storage} value={12.4} valueText="12.4 GB / 50 GB" aria-label="容量（空きあり）" />
      <Meter {...storage} value={38.2} valueText="38.2 GB / 50 GB" aria-label="容量（残りわずか）" />
      <Meter {...storage} value={48.9} valueText="48.9 GB / 50 GB" aria-label="容量（ほぼ満杯）" />
    </div>
  ),
};

// 点数は、高いほど良い。optimum を high より大きくし、範囲の文字は既定の「良い」「注意」「悪い」
export const HigherIsBetter: Story = {
  name: "高いほど良い",
  render: () => (
    <div className="space-y-4">
      <Meter value={92} low={50} high={80} optimum={100} aria-label="点数（高い）" />
      <Meter value={64} low={50} high={80} optimum={100} aria-label="点数（真ん中）" />
      <Meter value={31} low={50} high={80} optimum={100} aria-label="点数（低い）" />
    </div>
  ),
};

// 名前は、棒の上に置いた <Label htmlFor> で付ける
export const WithLabel: Story = {
  name: "ラベルと組み合わせる",
  render: () => (
    <div className="space-y-2">
      <Label htmlFor="storage">ストレージの使用量</Label>
      <Meter id="storage" {...storage} value={38.2} valueText="38.2 GB / 50 GB" />
    </div>
  ),
};
