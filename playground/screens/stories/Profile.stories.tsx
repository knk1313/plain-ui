import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";

// 画面の見本（#165）のプロフィール。人と AI の2つ。人のプロフィールのタブは、URL の # の後ろのクエリ（tab）に持つ
const meta = {
  title: "見本のページ/プロフィール",
  component: App,
  parameters: { padding: false, hash: "/profile/person" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Person: Story = { name: "人" };

// 人のプロフィールの「活動」のタブ。更新の記録を、貢献の記録で示す
export const PersonActivity: Story = { name: "人（活動のタブ）", parameters: { hash: "/profile/person?tab=activity" } };

// AI のプロフィール。名前の隣に「AI」と書き、得意なこと、使える道具、指示、今月の使える量を並べる
export const Assistant: Story = { name: "AI", parameters: { hash: "/profile/ai" } };
