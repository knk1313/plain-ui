import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "../card/Card.js";
import { Carousel } from "./Carousel.js";

const meta = {
  title: "まとめ方と切り替え/Carousel",
  component: Carousel,
  args: { "aria-label": "おすすめのテンプレート", children: null },
  decorators: [Story => <div className="max-w-md">{Story()}</div>],
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

const templates = [
  { title: "議事録", description: "日時、出席者、決まったこと、次の作業を書く。" },
  { title: "週報", description: "今週やったこと、来週やること、困っていることを書く。" },
  { title: "企画書", description: "目的、対象、進め方、費用を1枚にまとめる。" },
  { title: "障害の報告", description: "起きたこと、影響、原因、再発を防ぐ手立てを書く。" },
];

const slides = templates.map(t => (
  <Card key={t.title} className="h-40">
    <div className="space-y-2 p-6">
      <h3 className="text-base font-semibold text-foreground">{t.title}</h3>
      <p className="text-sm text-muted-foreground">{t.description}</p>
    </div>
  </Card>
));

export const Default: Story = { name: "自動で送らない", render: args => <Carousel {...args}>{slides}</Carousel> };

// 止めるボタンを左に置く。撮るときは動きを減らす設定にするので、止めた状態（「自動で切り替える」のボタン）で撮れる
export const AutoPlay: Story = {
  name: "自動で送る",
  render: args => (
    <Carousel {...args} autoPlay>
      {slides}
    </Carousel>
  ),
};

export const Single: Story = {
  name: "スライドが1枚",
  render: args => <Carousel {...args}>{slides.slice(0, 1)}</Carousel>,
};
