import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { Button } from "../button/Button.js";
import { Chip } from "./Chip.js";

const meta = {
  title: "操作と入力/Chip",
  component: Chip,
  args: { children: "状態：共有中" },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "外すボタンなし" };

export const Removable: Story = {
  name: "外すボタンあり",
  args: { onRemove: () => {}, removeLabel: "「状態：共有中」の絞り込みを外す" },
};

export const LongText: Story = {
  name: "長い文字（幅に収まらないときは末尾を省く）",
  render: () => (
    <div className="w-64">
      <Chip onRemove={() => {}} removeLabel="「フォルダ：2026年度の営業部の提案書と見積もりの控え」の絞り込みを外す">
        フォルダ：2026年度の営業部の提案書と見積もりの控え
      </Chip>
    </div>
  ),
};

const initialFilters = [
  { key: "status", label: "状態：共有中" },
  { key: "folder", label: "フォルダ：自分のドキュメント" },
  { key: "owner", label: "作成者：近藤" },
];

// docs/list.md の「かけている絞り込み」。外した後は、次のチップの外すボタンへ、なければ「絞り込み」のボタンへフォーカスを移す
function ActiveFilters() {
  const [filters, setFilters] = useState(initialFilters);
  const listRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moveFocus = (index: number) => {
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [];
      // 「絞り込み」のボタンは、いちばん外の要素の最初のボタン
      (buttons[Math.min(index, buttons.length - 1)] ?? rootRef.current?.querySelector("button"))?.focus();
    });
  };
  return (
    <div ref={rootRef} className="flex flex-col items-start gap-4">
      <Button>絞り込み</Button>
      {filters.length > 0 && (
        <ul ref={listRef} className="flex flex-wrap items-center gap-2" aria-label="かけている絞り込み">
          {filters.map((filter, index) => (
            <li key={filter.key}>
              <Chip
                onRemove={() => {
                  setFilters(current => current.filter(f => f.key !== filter.key));
                  moveFocus(index);
                }}
                removeLabel={`「${filter.label}」の絞り込みを外す`}
              >
                {filter.label}
              </Chip>
            </li>
          ))}
          {filters.length >= 2 && (
            <li>
              <Button variant="muted" size="sm" onClick={() => { setFilters([]); moveFocus(0); }}>
                すべて解除
              </Button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

export const Filters: Story = {
  name: "かけている絞り込み",
  render: () => <ActiveFilters />,
};
