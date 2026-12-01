import type { Meta, StoryObj } from "@storybook/react-vite";
import { Banner } from "./Banner.js";

const meta = {
  title: "通知と状態/Banner",
  component: Banner,
  args: { variant: "warning", children: "容量が残りわずかです。不要なドキュメントをゴミ箱に移動してください。" },
  argTypes: { variant: { control: "select", options: ["interactive", "danger", "success", "warning", "info", "inactive", "neutral"] } },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Warning: Story = {};
export const Danger: Story = { args: { variant: "danger", children: "アップロードできませんでした。時間をおいてもう一度アップロードしてください。" } };
export const Info: Story = { args: { variant: "info", children: "12月8日の10時から11時まで、メンテナンスのため保存できません。" } };
export const Success: Story = { args: { variant: "success", children: "すべてのドキュメントを移行しました。" } };
