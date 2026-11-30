import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./Badge.js";

const variants = ["interactive", "danger", "success", "warning", "info", "inactive", "neutral"] as const;

const meta = {
  title: "通知と状態/Badge",
  component: Badge,
  args: { children: "共有中", variant: "info" },
  argTypes: { variant: { control: "select", options: variants } },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Shared: Story = { name: "共有中（info）" };
export const Draft: Story = { name: "下書き（inactive）", args: { variant: "inactive", children: "下書き" } };

export const AllVariants: Story = {
  name: "すべてのくくり",
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {variants.map(v => <Badge key={v} variant={v}>{v}</Badge>)}
    </div>
  ),
};
