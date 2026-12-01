import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { EmptyState } from "./EmptyState.js";

const meta = {
  title: "通知と状態/EmptyState",
  component: EmptyState,
  args: { message: "まだドキュメントがありません。", actionLabel: "ドキュメントを作成する", onAction: fn() },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutAction: Story = {
  name: "次の操作なし",
  args: { message: "まだ通知はありません。", actionLabel: undefined, onAction: undefined },
};
