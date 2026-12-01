import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlusIcon, XIcon } from "lucide-react";
import { Button } from "./Button.js";

const meta = {
  title: "操作と入力/Button",
  component: Button,
  args: { children: "保存する" },
  argTypes: {
    variant: { control: "inline-radio", options: ["primary", "secondary", "ghost", "muted", "danger"] },
    size: { control: "inline-radio", options: ["sm", "md", "lg", "icon"] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: "primary" } };
export const Secondary: Story = {};
export const Ghost: Story = { args: { variant: "ghost" } };
export const Muted: Story = { args: { variant: "muted", size: "sm", children: "更新日" } };
export const Danger: Story = { args: { variant: "danger", children: "ゴミ箱に移動する" } };

export const WithIcon: Story = {
  name: "アイコンと文字",
  args: { variant: "primary", children: <><PlusIcon aria-hidden="true" className="size-4" />ドキュメントを作成する</> },
};

export const IconOnly: Story = {
  name: "アイコンだけ",
  args: { variant: "ghost", size: "icon", "aria-label": "閉じる", children: <XIcon aria-hidden="true" className="size-4" /> },
};

export const Saving: Story = {
  name: "処理中",
  args: { variant: "primary", pending: true, pendingLabel: "保存中", children: "保存する" },
};

// 押せないボタンにもフォーカスは止まる。押せない理由を近くに書き、aria-describedby で結ぶ（docs/interaction/states.md の押せない状態）
export const DisabledWithReason: Story = {
  name: "押せない理由を結ぶ",
  render: args => (
    <div className="space-y-2">
      <Button {...args} variant="primary" disabled aria-describedby="share-help">
        ドキュメントを共有する
      </Button>
      <p id="share-help" className="text-sm text-muted-foreground">
        共有するには、編集の権限が必要です。ワークスペースの管理者に依頼してください。
      </p>
    </div>
  ),
};

export const Sizes: Story = {
  name: "大きさ",
  render: args => (
    <div className="flex flex-wrap items-center gap-2">
      <Button {...args} size="sm">小さい</Button>
      <Button {...args} size="md">ふつう</Button>
      <Button {...args} size="lg">大きい</Button>
    </div>
  ),
};
