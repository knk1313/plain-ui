import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Tab, TabList, TabPanel, Tabs } from "./Tabs.js";

const meta = {
  title: "まとめ方と切り替え/Tabs",
  component: Tabs,
  args: { value: "content", onChange: () => {}, children: null },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

// 実際の画面では、選択をURLのクエリ（?tab=history など）から読み、onChange でURLに書く
export const Default: Story = {
  name: "ドキュメントの切り替え",
  render: function Render(args) {
    const [tab, setTab] = useState(args.value);
    return (
      <Tabs value={tab} onChange={setTab}>
        <TabList aria-label="ドキュメント">
          <Tab value="content">内容</Tab>
          <Tab value="comments">コメント</Tab>
          <Tab value="history">履歴</Tab>
        </TabList>
        <TabPanel value="content" className="mt-4">
          <p className="text-sm">週次の定例の議事録です。</p>
        </TabPanel>
        <TabPanel value="comments" className="mt-4">
          <p className="text-sm">まだコメントがありません。</p>
        </TabPanel>
        <TabPanel value="history" className="mt-4">
          <p className="text-sm">2026年11月24日に更新しました。</p>
        </TabPanel>
      </Tabs>
    );
  },
};

const manyTabs = [
  { value: "content", label: "内容" },
  { value: "comments", label: "コメント" },
  { value: "history", label: "履歴" },
  { value: "members", label: "共有メンバー" },
  { value: "links", label: "リンク" },
  { value: "settings", label: "設定" },
];

// 置き場所が狭いとき（スマートフォンの幅やサイドバーの中）。入りきらないタブを、末尾の「その他のタブ」のメニューにまとめる
function ManyTabs({ initial }: { initial: string }) {
  const [tab, setTab] = useState(initial);
  return (
    <div className="max-w-80">
      <Tabs value={tab} onChange={setTab}>
        <TabList aria-label="ドキュメント">
          {manyTabs.map(item => (
            <Tab key={item.value} value={item.value}>
              {item.label}
            </Tab>
          ))}
        </TabList>
        {manyTabs.map(item => (
          <TabPanel key={item.value} value={item.value} className="mt-4">
            <p className="text-sm">{item.label}の内容です。</p>
          </TabPanel>
        ))}
      </Tabs>
    </div>
  );
}

export const Overflow: Story = {
  name: "幅が狭いとき（その他にまとめる）",
  render: () => <ManyTabs initial="content" />,
};

// 選択中のタブはメニューにまとめず、並びの末尾に出す
export const OverflowSelected: Story = {
  name: "幅が狭いとき（後ろのタブを選んでいる）",
  render: () => <ManyTabs initial="settings" />,
};

// 開いた状態を見る（スクリーンショットにも使う）。「その他のタブ」のボタンを押して開く
export const OverflowOpened: Story = {
  name: "幅が狭いとき（その他を開いた状態）",
  render: () => <ManyTabs initial="content" />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "その他のタブ" }));
  },
};
