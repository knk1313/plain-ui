import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { BellIcon, MenuIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Header } from "../header/Header.js";
import { NavGroup, NavLink } from "../nav-group/NavGroup.js";
import { Sidebar } from "./Sidebar.js";

const meta = {
  title: "ナビゲーション/Sidebar",
  component: Sidebar,
  args: { children: null },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

// メニューの定義は1か所に置き、768px以上の区画とドロワー（または Header の nav）に同じものを渡す（NAVIGATION-005）
function Items() {
  return (
    <>
      <NavLink href="#" current>ドキュメント</NavLink>
      <NavLink href="#">テンプレート</NavLink>
      <NavLink href="#">ゴミ箱</NavLink>
      <NavGroup label="設定" defaultOpen>
        <NavLink href="#">ワークスペース</NavLink>
        <NavLink href="#">アカウント</NavLink>
      </NavGroup>
    </>
  );
}

function Body() {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold leading-normal">ドキュメント</h1>
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">チームで書いたドキュメントの一覧です。</p>
    </section>
  );
}

// Header を置かない画面。768px以上では区画をいつも出し、768px未満では本文の上のボタンからドロワーで開く
export const WithDrawer: Story = {
  name: "ドロワーと組む（Headerなし）",
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex">
        <Sidebar open={open} onClose={() => setOpen(false)}>
          <Items />
        </Sidebar>
        <main className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
          <div className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="メニューを開く" aria-haspopup="dialog" onClick={() => setOpen(true)}>
              <MenuIcon aria-hidden="true" className="size-4" />
            </Button>
          </div>
          <Body />
        </main>
      </div>
    );
  },
};

// ページの一部として置くとき（カードの中の見本など）。sticky を false にし、本文をスクロールすると区画も一緒に流れる
export const NotSticky: Story = {
  name: "画面に残さない（sticky={false}）",
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <div className="space-y-4 p-4">
        <div className="flex rounded-lg border">
          <Sidebar sticky={false} open={open} onClose={() => setOpen(false)}>
            <Items />
          </Sidebar>
          <div className="min-w-0 flex-1 space-y-4 p-4">
            <div className="md:hidden">
              <Button variant="ghost" size="icon" aria-label="メニューを開く" aria-haspopup="dialog" onClick={() => setOpen(true)}>
                <MenuIcon aria-hidden="true" className="size-4" />
              </Button>
            </div>
            <Body />
          </div>
        </div>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">下へスクロールしても、メニューは枠の中に残らず、枠と一緒に流れます。</p>
        <div aria-hidden="true" className="h-[150vh]" />
      </div>
    );
  },
};

// Header と組む画面。768px未満のメニューは Header の nav（ヘッダーのボタンから左のドロワーで開く）に任せ、Sidebar には open を渡さない
export const WithHeader: Story = {
  name: "Header と組む",
  render: () => (
    <>
      <Header brand="Plain Docs" nav={<Items />}>
        <Button variant="ghost" size="icon" aria-label="通知"><BellIcon aria-hidden="true" className="size-4" /></Button>
      </Header>
      <div className="flex">
        <Sidebar belowHeader>
          <Items />
        </Sidebar>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Body />
        </main>
      </div>
    </>
  ),
};

// 権限を得られる見込みのある項目は、隠さずに押せなくし、押せない理由と権限の得方を項目の下に書く（NAVIGATION-017）
export const DisabledWithReason: Story = {
  name: "押せない項目と理由",
  render: () => (
    <div className="flex">
      <Sidebar>
        <NavLink href="#" current>ドキュメント</NavLink>
        <NavLink href="#">テンプレート</NavLink>
        <NavLink href="#" disabled description="管理者の権限が必要です。ワークスペースの管理者に依頼してください。">
          テンプレートの管理
        </NavLink>
        <NavLink href="#">ゴミ箱</NavLink>
      </Sidebar>
      <main className="min-w-0 flex-1 p-4 md:p-6">
        <Body />
      </main>
    </div>
  ),
};

// ドロワーを開いた状態を見る。開くボタンは768px未満だけに出るので、ツールバーのビューポートを狭くして確かめる。
// 768px以上では区画がいつも出ていて、開くボタンがないので、押さずに終える
export const WithDrawerOpened: Story = {
  ...WithDrawer,
  name: "ドロワー（開いた状態、768px未満）",
  parameters: { viewport: { defaultViewport: "mobile1" }, screenshot: { widths: [390] } },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.queryByRole("button", { name: "メニューを開く" });
    if (trigger) await userEvent.click(trigger);
  },
};
