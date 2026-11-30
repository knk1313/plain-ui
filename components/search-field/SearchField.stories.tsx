import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { SearchField, type SearchFieldProps } from "./SearchField.js";

const meta = {
  title: "操作と入力/SearchField",
  component: SearchField,
  args: { "aria-label": "ドキュメントを検索", placeholder: "タイトルで検索", value: "", onChange: () => {} },
  decorators: [Story => <div className="max-w-sm"><Story /></div>],
} satisfies Meta<typeof SearchField>;

export default meta;
type Story = StoryObj<typeof meta>;

// URLのクエリ（?q=）の代わりに、確定した語を状態で持ち、知らせた語を下に出す
function DocumentSearch(args: SearchFieldProps) {
  const [q, setQ] = useState(args.value);
  return (
    <div className="space-y-2">
      <form role="search">
        <SearchField {...args} value={q} onChange={setQ} />
      </form>
      <p className="text-sm text-muted-foreground">URL：/documents{q ? `?q=${q}` : ""}</p>
    </div>
  );
}

export const Default: Story = { name: "入力のたびに検索する（既定）", render: args => <DocumentSearch {...args} /> };
export const WithValue: Story = { name: "入力がある", args: { value: "週次の定例" }, render: args => <DocumentSearch {...args} /> };
export const SearchOnEnter: Story = {
  name: "Enterで検索する",
  args: { searchOn: "enter", value: "議事録" },
  render: args => <DocumentSearch {...args} />,
};
export const Disabled: Story = { name: "押せない", args: { disabled: true, value: "議事録" } };
