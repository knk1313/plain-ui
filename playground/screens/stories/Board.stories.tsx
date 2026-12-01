import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { App } from "../src/App.js";

// 画面の見本（#165）のプロジェクトのボード（かんばん）。カードの「…」のメニューから別の列へ移す。
// マウスでは、カードを別の列へドラッグしても移せる（docs/list/board.md の「かんばんのボード」）
const meta = {
  title: "見本のページ/プロジェクトのボード",
  component: App,
  parameters: { padding: false, hash: "/board" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

const firstCard = "「料金のページの文言を見直す」の操作";

export const Default: Story = { name: "ボード" };

// カードの「…」のメニューを開いた状態。今の列のほかの列が、移す先として並ぶ
export const MenuOpened: Story = {
  name: "移す先のメニュー（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: firstCard }));
  },
};

// メニューで「進行中」に移した後。カードは進行中の列の末尾に移り、フォーカスは移したカードのメニューのボタンに残る
export const Moved: Story = {
  name: "メニューで移した後",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: firstCard }));
    await userEvent.click(canvas.getByRole("menuitem", { name: "「進行中」に移す" }));
    await expect(canvas.getByRole("button", { name: firstCard })).toHaveFocus();
  },
};
