import type { Meta, StoryObj } from "@storybook/react-vite";
import { PencilIcon, ShareIcon, Trash2Icon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Tooltip } from "./Tooltip.js";

const meta = {
  title: "操作と入力/Tooltip",
  component: Tooltip,
  args: { content: "共有する", children: <span /> },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

// アイコンだけのボタンの名前を、目で見る人にも示す。aria-label と同じ文字を出す
export const IconButtons: Story = {
  name: "アイコンだけのボタンの名前",
  render: () => (
    <div className="flex gap-2">
      <Tooltip content="タイトルを変更する">
        <Button variant="ghost" size="icon" aria-label="タイトルを変更する"><PencilIcon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
      <Tooltip content="共有する">
        <Button variant="ghost" size="icon" aria-label="共有する"><ShareIcon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
      <Tooltip content="ゴミ箱に移動する">
        <Button variant="ghost" size="icon" aria-label="ゴミ箱に移動する"><Trash2Icon aria-hidden="true" className="size-4" /></Button>
      </Tooltip>
    </div>
  ),
};

// 出た状態を見る（スクリーンショットにも使う）。キーボードでフォーカスを移して、すぐに出す
export const Opened: Story = {
  name: "出た状態",
  render: IconButtons.render,
  play: async ({ userEvent }) => {
    await userEvent.tab();
    await userEvent.tab();
  },
};
