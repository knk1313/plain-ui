import type { Meta, StoryObj } from "@storybook/react-vite";
import { AgentStep, AgentSteps } from "./AgentSteps.js";

const meta = {
  title: "ブロック/AgentSteps",
  component: AgentSteps,
  args: { children: null },
  decorators: [Story => <div className="max-w-md">{Story()}</div>],
} satisfies Meta<typeof AgentSteps>;

export default meta;
type Story = StoryObj<typeof meta>;

// 済み、実行中、待ちを、印と文字で示す。実行中の手順は aria-current="step" で読み上げる
export const Default: Story = {
  name: "済み、実行中、待ち",
  render: () => (
    <AgentSteps aria-label="作業の手順">
      <AgentStep title="質問の意図を整理する" status="done" />
      <AgentStep title="関係するページを検索する" status="done" detail="5件のページを見つけた" />
      <AgentStep title="見つけたページを読む" status="running" />
      <AgentStep title="返答をまとめる" status="pending" />
    </AgentSteps>
  ),
};

// 失敗した手順は、文字に加えて danger の色で示し、理由を補足に書く
export const Failed: Story = {
  name: "失敗",
  render: () => (
    <AgentSteps aria-label="作業の手順">
      <AgentStep title="関係するページを検索する" status="done" detail="3件のページを見つけた" />
      <AgentStep title="見つけたページを読む" status="failed" detail="ページを開けなかった。時間をおいてもう一度試してください。" />
      <AgentStep title="返答をまとめる" status="pending" />
    </AgentSteps>
  ),
};

// 長い名前は折り返し、印は1行目に揃えたまま
export const LongTitle: Story = {
  name: "長い名前",
  render: () => (
    <div className="max-w-xs">
      <AgentSteps aria-label="作業の手順">
        <AgentStep title="2026年度の営業部の提案書と見積もりの控えを読み、金額の食い違いを洗い出す" status="running" />
        <AgentStep title="食い違いを表にまとめる" status="pending" />
      </AgentSteps>
    </div>
  ),
};
