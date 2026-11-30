import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { decorators, parameters } from "./page.js";

// ドキュメントの詳細。開くドキュメントは、parameters の hash（URL の # の後ろ）で決める
const meta = {
  title: "見本のページ/ドキュメント管理/詳細",
  component: App,
  decorators,
  parameters: { ...parameters, hash: "/documents/42" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "詳細" };

export const NotFound: Story = {
  name: "見つからない",
  parameters: { hash: "/documents/9999" },
};
