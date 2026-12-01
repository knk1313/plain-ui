import type { Meta, StoryObj } from "@storybook/react-vite";
import { BellIcon } from "lucide-react";
import { Header } from "./Header.js";
import { Button } from "../button/Button.js";
import { NavLink } from "../nav-group/NavGroup.js";

const meta = {
  title: "ナビゲーション/Header",
  component: Header,
  args: {
    brand: "Plain Docs",
    nav: (
      <>
        <NavLink href="#" current>ドキュメント</NavLink>
        <NavLink href="#">ゴミ箱</NavLink>
      </>
    ),
    children: <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>,
  },
  // メニューのボタンは768px未満だけに出る。ツールバーのビューポートを狭くして確かめる
  parameters: { viewport: { defaultViewport: "mobile1" } },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// 768px未満で、メニューを左から出すドロワーで開いた状態を見る。
// 768px以上では開くボタンがないので、押さずに終える
export const MenuOpened: Story = {
  name: "メニュー（開いた状態、768px未満）",
  // 768px以上ではドロワーが閉じるので、撮るのは390pxだけにする
  parameters: { viewport: { defaultViewport: "mobile1" }, screenshot: { widths: [390] } },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.queryByRole("button", { name: "メニューを開く" });
    if (trigger) await userEvent.click(trigger);
  },
};
