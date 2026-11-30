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
      <div className="space-y-1">
        <NavLink href="#" current>ドキュメント</NavLink>
        <NavLink href="#">ゴミ箱</NavLink>
      </div>
    ),
    children: <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>,
  },
  // メニューのボタンは768px未満だけに出る。ツールバーのビューポートを狭くして確かめる
  parameters: { viewport: { defaultViewport: "mobile1" } },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
