import type { Meta, StoryObj } from "@storybook/react-vite";
import { CloseButton } from "./CloseButton.js";

const meta = {
  title: "操作と入力/CloseButton",
  component: CloseButton,
} satisfies Meta<typeof CloseButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "既定" };

export const CustomLabel: Story = {
  name: "名前を変える",
  args: { "aria-label": "通知を閉じる" },
};

export const Small: Story = { name: "小さい（sm）", args: { size: "sm" } };

export const Disabled: Story = { name: "無効", args: { disabled: true } };

// トーストのような、文と並べて右端に置く使い方
export const WithText: Story = {
  name: "文と並べる",
  render: args => (
    <div className="flex w-80 items-center gap-2 rounded-lg bg-popover p-4 text-popover-foreground shadow-md">
      <p className="flex-1 text-sm">保存しました。</p>
      <CloseButton {...args} />
    </div>
  ),
};
