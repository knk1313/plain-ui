import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { Popover } from "./Popover.js";

const meta = {
  title: "まとめ方と切り替え/Popover",
  component: Popover,
  args: { label: "絞り込む", children: null },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "小さなフォームを出す",
  render: args => (
    <Popover {...args}>
      <form className="space-y-4" onSubmit={e => e.preventDefault()}>
        <Field id="owner" label="作成者"><Input /></Field>
        <Field id="tag" label="タグ"><Input /></Field>
        <div className="flex justify-end">
          <Button type="submit" variant="primary">適用する</Button>
        </div>
      </form>
    </Popover>
  ),
};

export const Text: Story = {
  name: "補足の内容を出す",
  args: { label: "タグについて" },
  render: args => (
    <Popover {...args}>
      <p className="text-sm leading-relaxed">タグは、ドキュメントを分ける目印です。1つのドキュメントに5つまで付けられます。</p>
    </Popover>
  ),
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  name: "開いた状態",
  render: Default.render,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "絞り込む" }));
  },
};
