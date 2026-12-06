import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ExtractionReview, type ExtractionDecision, type ExtractionReviewProps } from "./ExtractionReview.js";

const quote = (text: string) => <p>「{text}」（1ページ目）</p>;

const items = [
  { id: "no", label: "請求書番号", value: "INV-2026-0412", confidence: 0.98, source: quote("請求書番号 INV-2026-0412") },
  { id: "date", label: "請求日", value: "2026-11-30", confidence: 0.91, source: quote("2026年11月30日") },
  { id: "total", label: "合計金額", value: "¥128,000", confidence: 0.62, source: quote("合計 ¥128,OOO") },
  { id: "name", label: "請求先", value: "株式会社サンプル", confidence: 0.88 },
];

const meta = {
  title: "ブロック/ExtractionReview",
  component: ExtractionReview,
  args: { items, decisions: {}, onDecide: () => {}, onSelect: () => {} },
  decorators: [Story => <div className="max-w-2xl"><Story /></div>],
} satisfies Meta<typeof ExtractionReview>;

export default meta;
type Story = StoryObj<typeof meta>;

function Review(args: ExtractionReviewProps) {
  const [decisions, setDecisions] = useState<Record<string, ExtractionDecision>>(args.decisions);
  const [selectedId, setSelectedId] = useState(args.selectedId);
  return (
    <ExtractionReview
      {...args}
      decisions={decisions}
      onDecide={(id, decision) =>
        setDecisions(prev => {
          const next = { ...prev };
          if (decision) next[id] = decision;
          else delete next[id];
          return next;
        })
      }
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );
}

export const Default: Story = { name: "未確認", render: args => <Review {...args} /> };
export const Opened: Story = { name: "根拠を開いた", args: { selectedId: "total" }, render: args => <Review {...args} /> };
export const Mixed: Story = {
  name: "判断が混ざる",
  args: { decisions: { no: { status: "accepted" }, date: { status: "edited", value: "2026-11-29" }, total: { status: "rejected" } } },
  render: args => <Review {...args} />,
};
export const Empty: Story = { name: "項目がない", args: { items: [] } };
