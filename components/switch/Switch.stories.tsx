import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Switch } from "./Switch.js";
import { Label } from "../label/Label.js";

const meta = {
  title: "操作と入力/Switch",
  component: Switch,
  args: { checked: false, onChange: () => {}, "aria-label": "メールで通知する" },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = { name: "オフ" };
export const On: Story = { name: "オン", args: { checked: true } };

export const Disabled: Story = {
  name: "押せない",
  render: args => (
    <div className="flex gap-4">
      <Switch {...args} disabled aria-label="オフで押せない" />
      <Switch {...args} checked disabled aria-label="オンで押せない" />
    </div>
  ),
};

// 実際の画面では、onChange で設定を保存し、保存した値を checked に渡す
export const WithLabel: Story = {
  name: "ラベルと組み合わせる",
  render: function Render() {
    const [email, setEmail] = useState(true);
    const [comment, setComment] = useState(false);
    const [mention, setMention] = useState(false);
    return (
      <div className="w-80 space-y-2">
        <div className="flex min-h-11 items-center">
          <div className="flex flex-1 items-start justify-between gap-4">
            <Label htmlFor="notify-email">メールで通知する</Label>
            <span className="flex h-lh shrink-0 items-center text-sm leading-tight">
              <Switch id="notify-email" checked={email} onChange={setEmail} />
            </span>
          </div>
        </div>
        <div className="flex min-h-11 items-center">
          <div className="flex flex-1 items-start justify-between gap-4">
            <Label htmlFor="notify-comment">コメントを通知する</Label>
            <span className="flex h-lh shrink-0 items-center text-sm leading-tight">
              <Switch id="notify-comment" checked={comment} onChange={setComment} />
            </span>
          </div>
        </div>
        {/* ラベルが折り返しても、スイッチはラベルの1行目に揃える */}
        <div className="flex min-h-11 items-center">
          <div className="flex flex-1 items-start justify-between gap-4">
            <Label htmlFor="notify-mention">自分あてのメンションと、参加しているドキュメントへのコメントを、メールでまとめて通知する</Label>
            <span className="flex h-lh shrink-0 items-center text-sm leading-tight">
              <Switch id="notify-mention" checked={mention} onChange={setMention} />
            </span>
          </div>
        </div>
      </div>
    );
  },
};
