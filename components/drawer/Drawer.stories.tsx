import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MenuIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { NavGroup, NavLink } from "../nav-group/NavGroup.js";
import { Drawer } from "./Drawer.js";

const meta = {
  title: "ダイアログ/Drawer",
  component: Drawer,
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

// 右から出す、詳細の見本
export const Details: Story = {
  name: "詳細（右から出す）",
  args: { open: false, onClose: () => {}, title: "ドキュメントの詳細", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>詳細を見る</Button>
        <Drawer open={open} onClose={() => setOpen(false)} title="ドキュメントの詳細">
          <dl className="space-y-4 text-sm">
            <div className="space-y-1">
              <dt className="text-muted-foreground">作成者</dt>
              <dd>近藤 優太</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-muted-foreground">更新日</dt>
              <dd>2026年11月30日</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-muted-foreground">フォルダ</dt>
              <dd>議事録</dd>
            </div>
          </dl>
        </Drawer>
      </>
    );
  },
};

// 768px未満で、ナビゲーションを左から出す（docs/navigation/header-and-transition.md の「ヘッダーと画面の移動」）。
// 768px以上ではメニューを常に表示するので、開くボタンは md:hidden で768px未満だけに出す
export const Navigation: Story = {
  name: "ナビゲーション（768px未満、左から出す）",
  args: { open: false, onClose: () => {}, title: "メニュー", side: "left", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button variant="ghost" size="icon" aria-label="メニューを開く" onClick={() => setOpen(true)}>
          <MenuIcon aria-hidden="true" className="size-4" />
        </Button>
        <Drawer open={open} onClose={() => setOpen(false)} title="メニュー" side="left">
          {/* 項目を選んだら閉じる。画面を移っても開いたままにしない */}
          <nav
            aria-label="メニュー"
            className="space-y-1"
            onClick={event => {
              if ((event.target as Element).closest("a")) setOpen(false);
            }}
          >
            <NavLink href="#" current>ドキュメント</NavLink>
            <NavLink href="#">ゴミ箱</NavLink>
            <NavGroup label="設定" defaultOpen>
              <NavLink href="#">ワークスペース</NavLink>
              <NavLink href="#">アカウント</NavLink>
            </NavGroup>
          </nav>
        </Drawer>
      </>
    );
  },
};

// 中身が画面の高さを超えるときは、見出しと閉じるボタンを残して、中身だけをスクロールする
export const LongContent: Story = {
  name: "長い中身",
  args: { open: false, onClose: () => {}, title: "変更の履歴", children: null },
  render: function Render() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>変更の履歴を見る</Button>
        <Drawer open={open} onClose={() => setOpen(false)} title="変更の履歴">
          <ol className="space-y-4">
            {Array.from({ length: 30 }, (_, i) => (
              <li key={i} className="text-sm leading-relaxed">11月{30 - (i % 30)}日　近藤 優太が本文を編集しました。</li>
            ))}
          </ol>
        </Drawer>
      </>
    );
  },
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const DetailsOpened: Story = {
  ...Details,
  name: "詳細（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "詳細を見る" }));
  },
};

export const NavigationOpened: Story = {
  ...Navigation,
  name: "ナビゲーション（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "メニューを開く" }));
  },
};

export const LongContentOpened: Story = {
  ...LongContent,
  name: "長い中身（開いた状態）",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "変更の履歴を見る" }));
  },
};
