import type { Meta, StoryObj } from "@storybook/react-vite";
import { FileTextIcon, FolderIcon } from "lucide-react";
import { TreeView, type TreeViewItem } from "./TreeView.js";

const folder = <FolderIcon aria-hidden="true" className="size-4" />;
const file = <FileTextIcon aria-hidden="true" className="size-4" />;

const items: TreeViewItem[] = [
  {
    id: "projects",
    label: "プロジェクト",
    icon: folder,
    children: [
      {
        id: "renewal",
        label: "サイトのリニューアル",
        icon: folder,
        children: [
          { id: "brief", label: "企画書.pdf", icon: file },
          { id: "minutes", label: "第3回の議事録", icon: file },
        ],
      },
      { id: "recruiting", label: "採用", icon: folder, children: [{ id: "job", label: "募集の要項", icon: file }] },
    ],
  },
  { id: "templates", label: "テンプレート", icon: folder, children: [{ id: "weekly", label: "週報", icon: file }] },
  { id: "readme", label: "はじめにお読みください", icon: file },
];

const meta = {
  title: "操作と入力/TreeView",
  component: TreeView,
  args: { "aria-label": "フォルダ", items },
  decorators: [Story => <div className="max-w-xs">{Story()}</div>],
} satisfies Meta<typeof TreeView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "閉じている" };
export const Expanded: Story = {
  name: "開いて1つを選んでいる",
  args: { defaultExpanded: ["projects", "renewal"], defaultValue: "minutes" },
};
