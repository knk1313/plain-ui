import type { Meta, StoryObj } from "@storybook/react-vite";
import { Progress } from "./Progress.js";
import { Label } from "../label/Label.js";

const meta = {
  title: "通知と状態/Progress",
  component: Progress,
  args: { value: 40, "aria-label": "アップロードの進み具合" },
  decorators: [Story => <div className="w-80">{Story()}</div>],
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "値あり" };
export const WithValue: Story = { name: "値の文字を出す", args: { showValue: true } };
export const Indeterminate: Story = { name: "値なし", args: { value: undefined, "aria-label": "アップロードの準備" } };

export const Range: Story = {
  name: "始めと終わり",
  render: () => (
    <div className="space-y-4">
      <Progress value={0} showValue aria-label="始めたばかり" />
      <Progress value={12} max={12} showValue aria-label="終わった" />
    </div>
  ),
};

// 名前は、棒の上に置いた <Label htmlFor> で付ける。件数のような値の文字は、ラベルの行に書く
export const WithLabel: Story = {
  name: "ラベルと組み合わせる",
  render: () => (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="upload-progress">報告書.pdf をアップロード中</Label>
        <Progress id="upload-progress" value={64} showValue />
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor="import-progress">ドキュメントを取り込み中</Label>
          <span className="text-sm tabular-nums text-muted-foreground">12件中3件</span>
        </div>
        <Progress id="import-progress" value={3} max={12} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="export-progress">書き出しを準備中</Label>
        <Progress id="export-progress" />
      </div>
    </div>
  ),
};
