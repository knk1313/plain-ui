import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";

// 画面の見本（#165）のチャットの始めの画面。入力欄と、話題の候補を並べる
const meta = {
  title: "見本のページ/チャットの始めの画面",
  component: App,
  parameters: { padding: false, hash: "/chat" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "始めの画面" };

// 話題の候補を押した後。候補の文を入力欄に入れ、すぐには送らずに入力欄へフォーカスを移す
export const Suggested: Story = {
  name: "候補を選んだ後",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "今週の議事録を要約する" }));
  },
};
