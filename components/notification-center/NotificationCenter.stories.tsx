import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { fn } from "storybook/test";
import { Button } from "../button/Button.js";
import { NotificationCenter, type NotificationCenterItem } from "./NotificationCenter.js";

// スクリーンショットが日によって変わらないように、今の時刻を決めておく
const now = new Date(2026, 11, 1, 15, 0);
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);

const notifications: NotificationCenterItem[] = [
  {
    id: "n-4",
    unread: true,
    href: "#/documents/42",
    title: "近藤さんが「週次の定例の議事録」を共有しました。",
    body: "閲覧と編集ができます。",
    time: minutesAgo(3),
  },
  {
    id: "n-3",
    unread: true,
    href: "#/documents/40",
    title: "佐藤さんが「デザインの決まりの見直し」の編集を求めています。",
    time: minutesAgo(45),
    actions: (
      <>
        <Button size="sm" variant="primary">承認する</Button>
        <Button size="sm">断る</Button>
      </>
    ),
  },
  {
    id: "n-2",
    href: "#/documents/39",
    title: "「リリースの手順」にコメントが付きました。",
    body: "版を上げる前に、変更履歴の書き方を確かめてください。",
    time: minutesAgo(5 * 60),
  },
  {
    id: "n-1",
    title: "書き出しが終わりました。",
    time: new Date(2026, 10, 24, 9, 5),
  },
];

const meta = {
  title: "ブロック/NotificationCenter",
  component: NotificationCenter,
  args: { notifications, now, onOpen: fn(), onMarkAllAsRead: fn() },
} satisfies Meta<typeof NotificationCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "未読あり（閉じた状態）",
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  name: "開いた状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^通知/ }));
  },
};

// 開くボタンはベルのアイコンだけなので、名前「通知」をツールチップで見せる。キーボードでフォーカスすると、すぐに出る
export const ButtonTooltip: Story = {
  name: "開くボタンの名前（ツールチップ）",
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};

export const AllRead: Story = {
  name: "すべて既読（開いた状態）",
  args: { notifications: notifications.map(notification => ({ ...notification, unread: false })) },
  play: Opened.play,
};

export const Empty: Story = {
  name: "0件（開いた状態）",
  args: { notifications: [] },
  play: Opened.play,
};

export const ManyUnread: Story = {
  name: "未読が99件より多い",
  args: {
    notifications: Array.from({ length: 120 }, (_, index) => ({
      id: `n-${index}`,
      unread: true,
      href: `#/documents/${index}`,
      title: `「議事録 第${120 - index}回」にコメントが付きました。`,
      time: minutesAgo(index * 10),
    })),
  },
};

// 使う側が既読の状態を持つ形。通知を開くとその通知を、「すべて既読にする」ですべてを既読にする
export const Controlled: Story = {
  name: "既読にする操作（使う側が状態を持つ）",
  render: function Render(args) {
    const [items, setItems] = useState(args.notifications);
    return (
      <NotificationCenter
        {...args}
        notifications={items}
        onOpen={(opened, event) => {
          event.preventDefault();
          setItems(current => current.map(item => (item.id === opened.id ? { ...item, unread: false } : item)));
        }}
        onMarkAllAsRead={() => setItems(current => current.map(item => ({ ...item, unread: false })))}
      />
    );
  },
};
