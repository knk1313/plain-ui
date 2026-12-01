import type { Meta, StoryObj } from "@storybook/react-vite";
import { useId, useState } from "react";
import { Button } from "../button/Button.js";
import { TagGroup, type TagGroupItem } from "./TagGroup.js";

const tags: TagGroupItem[] = [
  { key: "estimate", label: "見積もり" },
  { key: "proposal", label: "提案書" },
  { key: "contract", label: "契約書" },
];

const meta = {
  title: "操作と入力/TagGroup",
  component: TagGroup,
  args: { "aria-label": "付けたタグ", items: tags },
} satisfies Meta<typeof TagGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "外すボタンなし" };

const initialFilters: TagGroupItem[] = [
  { key: "status", label: "状態：共有中" },
  { key: "folder", label: "フォルダ：自分のドキュメント" },
  { key: "owner", label: "作成者：近藤" },
];

// docs/list/search.md の「絞り込み」の、かけている絞り込み。すべて外したら「絞り込み」のボタンへフォーカスを移す
function ActiveFilters({ initial = initialFilters }: { initial?: TagGroupItem[] }) {
  const [filters, setFilters] = useState(initial);
  // Button は ref を受け取らないので、id でフォーカスを移す
  const filterButtonId = useId();
  const focusFilterButton = () => document.getElementById(filterButtonId)?.focus();
  return (
    <div className="flex flex-col items-start gap-4">
      <Button id={filterButtonId}>絞り込み</Button>
      {filters.length > 0 && (
        <div className="flex max-w-full flex-wrap items-center gap-2">
          <TagGroup
            aria-label="かけている絞り込み"
            items={filters}
            onRemove={key => setFilters(current => current.filter(filter => filter.key !== key))}
            removeLabel={item => `「${item.label}」の絞り込みを外す`}
            onEmpty={focusFilterButton}
          />
          {filters.length >= 2 && (
            <Button
              variant="muted"
              size="sm"
              onClick={() => {
                setFilters([]);
                focusFilterButton();
              }}
            >
              すべて解除
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export const Filters: Story = {
  name: "かけている絞り込み（外せる）",
  render: () => <ActiveFilters />,
};

export const LongText: Story = {
  name: "長い文字（幅に収まらないときは末尾を省く）",
  render: () => (
    <div className="w-64">
      <ActiveFilters
        initial={[
          { key: "folder", label: "フォルダ：2026年度の営業部の提案書と見積もりの控え" },
          { key: "status", label: "状態：共有中" },
        ]}
      />
    </div>
  ),
};
