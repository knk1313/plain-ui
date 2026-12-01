import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentForm, type AgentTool } from "./AgentForm.js";

const tools: AgentTool[] = [
  { value: "web-search", label: "ウェブ検索" },
  { value: "files", label: "共有フォルダのファイルを読む" },
  { value: "calendar", label: "カレンダーの予定を読む" },
  { value: "image", label: "画像の生成" },
];

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

const meta = {
  title: "ブロック/AgentForm",
  component: AgentForm,
  args: { tools, onSubmit: async () => wait(800) },
  decorators: [Story => <div className="max-w-xl">{Story()}</div>],
} satisfies Meta<typeof AgentForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// 新しく作る。名前と指示が必須で、道具は0個以上を選ぶ
export const Default: Story = { name: "新しく作る" };

// 作ったエージェントを直す。最初の値を渡し、ボタンの文言を替える
export const Edit: Story = {
  name: "直す",
  args: {
    defaultValues: {
      name: "議事録の係",
      instructions: "会議の書き起こしから、決まったこと、持ち越したこと、担当と期限を、箇条書きでまとめる。推測で担当を決めない。",
      tools: ["files", "calendar"],
    },
    submitLabel: "変更を保存する",
  },
};

// 何も入れずに送ると、項目ごとのエラーと、2つ以上のエラーのまとめを出す
export const Errors: Story = {
  name: "送信したときのエラー",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "エージェントを作る" }));
  },
};

// ダイアログの中や、h2 の節の中に置くときは、見出しを h3 にする
export const Level3: Story = {
  name: "見出しの階層が3",
  render: args => (
    <section className="space-y-6">
      <h2 className="text-xl leading-normal font-semibold">エージェントを作る</h2>
      <AgentForm {...args} level={3} />
    </section>
  ),
};
