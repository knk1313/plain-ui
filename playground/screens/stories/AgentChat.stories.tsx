import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { workingAgentMessages } from "../src/data.js";

// 画面の見本（#165）の、複数のエージェントとのチャット。返答は、どのエージェントが送ったかを見える見出しで分け、
// 考えた過程、ウェブ検索の結果、作業の手順を、返答の本文の上に置く
const meta = {
  title: "見本のページ/複数のエージェントとのチャット",
  component: App,
  parameters: { padding: false, hash: "/agents" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "会話" };

// 最後の返答が作業中。考えている秒数、見つかった分の検索の結果、実行中の手順を出し、送信のボタンを「生成を止める」に替える
export const Working: Story = {
  name: "作業中",
  args: { agentMessages: workingAgentMessages },
};

// 考えた過程と、ウェブ検索の結果を開いた状態
export const Expanded: Story = {
  name: "考えと検索の結果を開いた状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText(/秒考えました/));
    await userEvent.click(canvas.getByText(/ウェブを検索し/));
  },
};
