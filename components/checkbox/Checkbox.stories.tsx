import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Checkbox } from "./Checkbox.js";
import { FieldError } from "../field-error/FieldError.js";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";

const meta = {
  title: "操作と入力/Checkbox",
  component: Checkbox,
  args: { children: "利用規約に同意する" },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "ラベルの文字と組み合わせる" };
export const Checked: Story = { name: "選んだ状態", args: { defaultChecked: true } };
export const Indeterminate: Story = { name: "一部だけ選んだ状態", args: { children: "すべて選ぶ", indeterminate: true } };

// エラーは、チェックボックスのすぐ下に出し、aria-describedby で結び付ける（docs/form.md）
export const Invalid: Story = {
  name: "エラー",
  render: args => (
    <div>
      <Checkbox {...args} required aria-invalid aria-describedby="terms-error" />
      <FieldError id="terms-error">利用規約に同意してください。</FieldError>
    </div>
  ),
};

// 押せない理由は近くに書く（docs/interaction.md）
export const Disabled: Story = {
  name: "押せない",
  render: () => (
    <div className="space-y-2">
      <div>
        <Checkbox disabled aria-describedby="notify-help">コメントをメールで知らせる</Checkbox>
        <Checkbox disabled defaultChecked aria-describedby="notify-help">共有をメールで知らせる</Checkbox>
      </div>
      <p id="notify-help" className="text-sm leading-relaxed text-muted-foreground">通知の設定は、チームの管理者だけが変えられます。</p>
    </div>
  ),
};

const rows = [
  { id: 42, title: "週次の定例の議事録", folder: "マイフォルダ" },
  { id: 41, title: "週次の定例の議事録（11月17日）", folder: "チームの共有" },
  { id: 40, title: "デザインの決まりの見直し", folder: "マイフォルダ" },
];

// 表の行の選択。ラベルの文字は置かず、aria-label で行の名前を付ける。見出しの「すべて選ぶ」は、一部だけ選んだときに indeterminate にする
export const InTable: Story = {
  name: "表の行を選ぶ",
  render: function Render() {
    const [selected, setSelected] = useState<number[]>([42]);
    const all = selected.length === rows.length;
    const some = selected.length > 0 && !all;
    return (
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>
              <Checkbox aria-label="すべて選ぶ" checked={all} indeterminate={some} onChange={() => setSelected(all ? [] : rows.map(r => r.id))} />
            </TableHeaderCell>
            <TableHeaderCell>タイトル</TableHeaderCell>
            <TableHeaderCell>元のフォルダ</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(r => (
            <TableRow key={r.id}>
              <TableCell>
                <Checkbox
                  aria-label={`${r.title}を選ぶ`}
                  checked={selected.includes(r.id)}
                  onChange={e => setSelected(s => (e.target.checked ? [...s, r.id] : s.filter(id => id !== r.id)))}
                />
              </TableCell>
              <TableCell className="min-w-48">{r.title}</TableCell>
              <TableCell className="whitespace-nowrap">{r.folder}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  },
};

// 複数行の文章の横に置くときは、1行目を44pxの行にし、チェックボックスの中央と揃える（docs/layout.md の LAYOUT-001）
export const WithMultilineText: Story = {
  name: "複数行の文章の横に置く",
  render: () => (
    <ul className="divide-y">
      {rows.map(r => (
        <li key={r.id} className="flex items-start">
          <Checkbox aria-labelledby={`row-${r.id}-title`} />
          <div className="pb-2 text-sm">
            <p id={`row-${r.id}-title`} className="flex min-h-11 items-center leading-tight">{r.title}</p>
            <p className="leading-tight text-muted-foreground">{r.folder}</p>
          </div>
        </li>
      ))}
    </ul>
  ),
};
