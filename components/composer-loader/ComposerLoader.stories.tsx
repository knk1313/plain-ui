import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { Textarea } from "../textarea/Textarea.js";
import { ComposerLoader } from "./ComposerLoader.js";

const meta = {
  title: "通知と状態/ComposerLoader",
  component: ComposerLoader,
  args: { pending: true },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof ComposerLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "生成中" };
export const Waiting: Story = { name: "文言を替える", args: { label: "返答を待っています" } };

// 入力欄の上に置き、生成を始める・止めるで、同じ領域の中身だけを出し入れする。
// 送信と止めるのボタンは、コンポーザーの部品ができるまでの仮の組み立てである
function ComposerExample() {
  const [pending, setPending] = useState(false);
  return (
    <div className="space-y-2">
      <ComposerLoader pending={pending} />
      <Textarea aria-label="メッセージ" defaultValue="来週の定例の議題を3つ挙げてください。" />
      <div className="flex justify-end">
        <Button variant={pending ? "secondary" : "primary"} onClick={() => setPending(!pending)}>
          {pending ? "生成を止める" : "送信する"}
        </Button>
      </div>
    </div>
  );
}

export const WithComposer: Story = { name: "入力欄のそばに置く", render: () => <ComposerExample /> };

export const WithComposerPending: Story = {
  name: "入力欄のそばで生成中",
  render: () => <ComposerExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "送信する" }));
  },
};
