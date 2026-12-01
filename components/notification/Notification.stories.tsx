import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/Button.js";
import { Notification } from "./Notification.js";

// スクリーンショットが日によって変わらないように、今の時刻を決めておく
const now = new Date(2026, 11, 1, 15, 0);
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60 * 1000);

const meta = {
  title: "通知と状態/Notification",
  component: Notification,
  args: {
    title: "近藤さんが「週次の定例の議事録」を共有しました。",
    children: "閲覧と編集ができます。",
    time: minutesAgo(3),
    now,
  },
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof Notification>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unread: Story = {
  name: "未読",
  args: { unread: true, href: "#/documents/42" },
};

export const Read: Story = {
  name: "既読",
  args: { href: "#/documents/42", time: minutesAgo(5 * 60) },
};

export const Older: Story = {
  name: "24時間より前（日付と時刻で書く）",
  args: { href: "#/documents/42", time: new Date(2026, 10, 24, 9, 5) },
};

export const WithActions: Story = {
  name: "操作あり",
  args: {
    unread: true,
    href: "#/documents/40",
    title: "佐藤さんが「デザインの決まりの見直し」の編集を求めています。",
    children: "承認すると、佐藤さんがこのドキュメントを編集できるようになります。",
    time: minutesAgo(45),
    actions: (
      <>
        <Button size="sm" variant="primary">承認する</Button>
        <Button size="sm">断る</Button>
      </>
    ),
  },
};

export const WithoutLink: Story = {
  name: "開く先なし（本文なし）",
  args: { title: "書き出しが終わりました。", children: undefined, time: minutesAgo(0) },
};

export const LongText: Story = {
  name: "長い題と本文",
  args: {
    unread: true,
    href: "#/documents/40",
    title: "近藤さんが「2026年度の営業部の提案書と見積もりの控え（第3版、取引先への送付前の確認用）」を共有しました。",
    children: "共有の相手に開発チームとデザインチームが加わりました。閲覧だけができ、コメントと編集はできません。",
    time: minutesAgo(23 * 60),
  },
};

// 通知センター（#66）で並べる形の見本。並べる側で now を1つ渡し、一覧の中で数え方をそろえる
export const List: Story = {
  name: "並べた形",
  render: () => (
    <ul aria-label="通知" className="divide-y border-y">
      <li>
        <Notification unread href="#/documents/42" title="近藤さんが「週次の定例の議事録」を共有しました。" time={minutesAgo(3)} now={now}>
          閲覧と編集ができます。
        </Notification>
      </li>
      <li>
        <Notification
          unread
          href="#/documents/40"
          title="佐藤さんが「デザインの決まりの見直し」の編集を求めています。"
          time={minutesAgo(45)}
          now={now}
          actions={
            <>
              <Button size="sm" variant="primary">承認する</Button>
              <Button size="sm">断る</Button>
            </>
          }
        />
      </li>
      <li>
        <Notification href="#/documents/39" title="「リリースの手順」にコメントが付きました。" time={new Date(2026, 10, 24, 9, 5)} now={now}>
          版を上げる前に、変更履歴の書き方を確かめてください。
        </Notification>
      </li>
    </ul>
  ),
};
