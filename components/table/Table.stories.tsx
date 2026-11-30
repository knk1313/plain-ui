import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./Table.js";
import { SortableHeader, type SortDirection } from "./SortableHeader.js";
import { Badge } from "../badge/Badge.js";
import type { StatusVariant } from "../../lib/variant.js";

type Status = "draft" | "shared";

// 状態の文言とバッジの色の唯一の参照元（docs/color.md）。下書きは目的にまだ届いていないので inactive にする
const statusLabel = { draft: "下書き", shared: "共有中" } as const satisfies Record<Status, string>;
const statusVariant = { draft: "inactive", shared: "info" } as const satisfies Record<Status, StatusVariant>;

const rows: { id: number; title: string; status: Status; updatedAt: string }[] = [
  { id: 42, title: "週次の定例の議事録", status: "draft", updatedAt: "2026-11-24" },
  { id: 41, title: "週次の定例の議事録（11月17日）", status: "shared", updatedAt: "2026-11-17" },
  { id: 40, title: "デザインの決まりの見直し", status: "shared", updatedAt: "2026-11-12" },
];

const meta = {
  title: "表/Table",
  component: Table,
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sortable: Story = {
  name: "並べ替えのできる表",
  render: function Render() {
    const [sort, setSort] = useState<SortDirection>("descending");
    const sorted = [...rows].sort((a, b) => (sort === "ascending" ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt));
    return (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>タイトル</TableHeaderCell>
            <TableHeaderCell className="text-center">状態</TableHeaderCell>
            <SortableHeader direction={sort} onSort={() => setSort(s => (s === "descending" ? "ascending" : "descending"))}>更新日</SortableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map(r => (
            <TableRow key={r.id}>
              <TableCell className="min-w-48">{r.title}</TableCell>
              <TableCell className="whitespace-nowrap text-center">
                <Badge variant={statusVariant[r.status]}>{statusLabel[r.status]}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">{r.updatedAt.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1年$2月$3日")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  },
};
