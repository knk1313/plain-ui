import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentThinking } from "./AgentThinking.js";

const meta = {
  title: "ブロック/AgentThinking",
  component: AgentThinking,
  args: { thinking: false, seconds: 12, children: null },
  decorators: [Story => <div className="max-w-xl">{Story()}</div>],
} satisfies Meta<typeof AgentThinking>;

export default meta;
type Story = StoryObj<typeof meta>;

const process =
  "来週の定例の議題を3つ挙げる依頼である。\n先週の議事録では、リリースの日程と、問い合わせの増え方が持ち越しになっている。\n新しく決めることとして、採用の面接の分担も入れる。";

// 考え終わった後。既定はたたんでおき、「考えた過程を見る」で開く
export const Default: Story = {
  name: "考え終わった",
  args: { thinking: false, seconds: 12, children: process },
};

// 考えている間は、スピナーと、何秒考えているかを書く。秒数は使う側が1秒ごとに増やして渡す（docs/components/agent-thinking.md の例）
export const Thinking: Story = {
  name: "考えている",
  args: { thinking: true, seconds: 8, children: "来週の定例の議題を3つ挙げる依頼である。" },
};

// 開いた状態。考えた過程を、返答の本文と分けて左の線で区切る
export const Opened: Story = {
  name: "開いた状態",
  args: { thinking: false, seconds: 75, children: process },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("考えた過程を見る"));
  },
};

// 返答の上に置く
export const WithReply: Story = {
  name: "返答の上に置く",
  args: { thinking: false, seconds: 12, children: process },
  render: args => (
    <article className="space-y-2 text-base leading-relaxed">
      <AgentThinking {...args} />
      <p>来週の定例の議題は、次の3つがよいと思います。リリースの日程、問い合わせの増え方、採用の面接の分担です。</p>
    </article>
  ),
};
