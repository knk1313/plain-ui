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
