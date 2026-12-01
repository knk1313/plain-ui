import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { DataGrid, type DataGridColumn, type DataGridRow } from "./DataGrid.js";

// 見積もりの明細を表計算のように直す。単位は品目から決まるので、編集できない列にする
const columns: DataGridColumn[] = [
  { key: "item", label: "品目", className: "min-w-48" },
  { key: "quantity", label: "数量", inputMode: "numeric", className: "whitespace-nowrap text-right" },
  { key: "unit", label: "単位", readOnly: true, className: "whitespace-nowrap" },
  { key: "price", label: "単価（円）", inputMode: "numeric", className: "whitespace-nowrap text-right" },
  { key: "note", label: "備考", className: "min-w-48" },
];

const initialRows: DataGridRow[] = [
  { id: "1", item: "ノートパソコン", quantity: "3", unit: "台", price: "148000", note: "" },
  { id: "2", item: "外付けのディスプレイ", quantity: "3", unit: "台", price: "32800", note: "27インチ" },
  { id: "3", item: "キーボード", quantity: "5", unit: "個", price: "6980", note: "" },
  { id: "4", item: "設定の作業", quantity: "1", unit: "式", price: "50000", note: "初期設定と納品の立ち会い" },
];

const meta = {
  title: "表/DataGrid",
  component: DataGrid,
  args: { "aria-label": "見積もりの明細", columns, rows: initialRows, onChange: () => {} },
  // 値を状態で持ち、確定した値を表に戻す
  render: function Render(args) {
    const [rows, setRows] = useState(args.rows);
    return (
      <DataGrid
        {...args}
        rows={rows}
        onChange={(rowId, columnKey, value) =>
          setRows(prev => prev.map(row => (row.id === rowId ? { ...row, [columnKey]: value } : row)))
        }
      />
    );
  },
} satisfies Meta<typeof DataGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "セルを編集できる表" };

// 操作のしかたを、表の上の補足の説明に書き、aria-describedby で結ぶ
export const WithDescription: Story = {
  name: "見出しと操作の説明と組み合わせる",
  render: function Render(args) {
    const [rows, setRows] = useState(args.rows);
    return (
      <div className="space-y-2">
        <h2 id="estimate-title" className="text-base font-semibold text-foreground">
          見積もりの明細
        </h2>
        <p id="estimate-help" className="text-sm text-muted-foreground">
          矢印キーでセルを選び、Enter キーかダブルクリックで編集します。Enter キーで確定し、Esc キーで取り消します。
        </p>
        <DataGrid
          aria-labelledby="estimate-title"
          aria-describedby="estimate-help"
          columns={args.columns}
          rows={rows}
          onChange={(rowId, columnKey, value) =>
            setRows(prev => prev.map(row => (row.id === rowId ? { ...row, [columnKey]: value } : row)))
          }
        />
      </div>
    );
  },
};

// セルを選んだ状態を見る（スクリーンショットにも使う）。セルを押して、矢印キーで隣へ移る
export const Focused: Story = {
  name: "セルを選んだ状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("rowheader", { name: "ノートパソコン" }));
    await userEvent.keyboard("{ArrowRight}{ArrowDown}");
  },
};

// 編集中の状態を見る（スクリーンショットにも使う）。セルを選んで Enter キーで編集を始める
export const Editing: Story = {
  name: "編集中の状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("rowheader", { name: "外付けのディスプレイ" }));
    await userEvent.keyboard("{ArrowRight}{Enter}");
  },
};

// 行が多い表は、className で枠の高さを決め、枠の中で縦にスクロールする。見出しの行は枠の上端に残る。
// 最後のセルへ移って、見出しの行が残ることを見る（スクリーンショットにも使う）
export const StickyHeader: Story = {
  name: "見出しの行を固定する",
  args: {
    className: "max-h-72",
    rows: Array.from({ length: 12 }, (_, index) => ({
      id: String(index + 1),
      item: `品目 ${index + 1}`,
      quantity: String(index + 1),
      unit: "個",
      price: String((index + 1) * 1000),
      note: "",
    })),
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("rowheader", { name: "品目 1" }));
    await userEvent.keyboard("{Control>}{End}{/Control}");
  },
};
