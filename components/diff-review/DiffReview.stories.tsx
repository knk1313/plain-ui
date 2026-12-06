import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { DiffReview, type DiffDecision, type DiffReviewProps } from "./DiffReview.js";
import { sampleFiles } from "./sample.js";

const meta = {
  title: "ブロック/DiffReview",
  component: DiffReview,
  args: { files: sampleFiles, decisions: {}, onDecide: () => {} },
  decorators: [Story => <div className="max-w-3xl"><Story /></div>],
} satisfies Meta<typeof DiffReview>;

export default meta;
type Story = StoryObj<typeof meta>;

// 判断を状態で持つ
function Review(args: DiffReviewProps) {
  const [decisions, setDecisions] = useState<Record<string, DiffDecision>>(args.decisions);
  return (
    <DiffReview
      {...args}
      decisions={decisions}
      onDecide={(ids, decision) =>
        setDecisions(prev => {
          const next = { ...prev };
          for (const id of ids) {
            if (decision) next[id] = decision;
            else delete next[id];
          }
          return next;
        })
      }
    />
  );
}

export const Default: Story = { name: "未確認", render: args => <Review {...args} /> };
export const Partial: Story = { name: "一部を判断した", args: { decisions: { "refunds-limits": "accepted", "approval-needs": "rejected" } }, render: args => <Review {...args} /> };
export const Done: Story = { name: "すべて判断した", args: { decisions: { "refunds-limits": "accepted", "refunds-refund": "accepted", "approval-needs": "accepted" } }, render: args => <Review {...args} /> };
export const Split: Story = { name: "左右に並べる", args: { defaultView: "split" }, render: args => <Review {...args} /> };
export const Collapsed: Story = { name: "ファイルをたたむ", args: { defaultCollapsed: true }, render: args => <Review {...args} /> };
export const Empty: Story = { name: "差分がない", args: { files: [] } };
