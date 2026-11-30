import type { Meta, StoryObj } from "@storybook/react-vite";
import { Breadcrumb } from "./Breadcrumb.js";

const meta = {
  title: "ナビゲーション/Breadcrumb",
  component: Breadcrumb,
  args: { items: [{ label: "ドキュメント", href: "#" }, { label: "週次の定例の議事録" }] },
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Deep: Story = {
  name: "3段",
  args: { items: [{ label: "ワークスペース", href: "#" }, { label: "メンバー", href: "#" }, { label: "メンバーの招待" }] },
};
