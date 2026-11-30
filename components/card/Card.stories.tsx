import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "./Card.js";

const meta = {
  title: "まとめ方と切り替え/Card",
  component: Card,
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card className="max-w-md space-y-2">
      <h2 className="text-lg font-medium leading-normal">共有している相手</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">開発チーム、デザインチーム</p>
    </Card>
  ),
};
