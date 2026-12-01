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

// メッセージの並びの末尾に置き、返答を待つ・待ち終わるで、同じ領域の中身だけを出し入れする。
// 入力欄の横には置かない。送信と止めるのボタンは、コンポーザーの部品ができるまでの仮の組み立てである
function ComposerExample() {
  const [pending, setPending] = useState(false);
  return (
    <div className="space-y-4">
      <ol aria-label="メッセージ" className="space-y-2">
        <li className="ml-auto w-fit rounded-lg bg-secondary px-4 py-2 text-base text-secondary-foreground">来週の定例の議題を3つ挙げてください。</li>
      </ol>
      <ComposerLoader pending={pending} />
      <Textarea aria-label="メッセージ" defaultValue="" />
      <div className="flex justify-end">
        <Button variant={pending ? "secondary" : "primary"} onClick={() => setPending(!pending)}>
          {pending ? "生成を止める" : "送信する"}
        </Button>
      </div>
    </div>
  );
}

export const WithComposer: Story = { name: "メッセージの並びの末尾に置く", render: () => <ComposerExample /> };

export const WithComposerPending: Story = {
  name: "返答を待っている",
  render: () => <ComposerExample />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "送信する" }));
  },
};
