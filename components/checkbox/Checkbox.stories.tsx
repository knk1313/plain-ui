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

// エラーは、チェックボックスのすぐ下に出し、aria-describedby で結び付ける（docs/form/error-announcement.md）
export const Invalid: Story = {
  name: "エラー",
  render: args => (
    <div>
      <Checkbox {...args} required aria-invalid aria-describedby="terms-error" />
      <FieldError id="terms-error">利用規約に同意してください。</FieldError>
    </div>
  ),
};

// 押せない理由は近くに書く（docs/interaction/states.md）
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

// ラベルの文字が折り返したとき。箱は文字の1行目に揃う（Radio と同じ形）。
// 1行に収まる短い文言にするのが決まりだが、狭い幅や文字の拡大で折り返すことがあるので、揃いを pnpm check:alignment で測る
export const WrappedLabel: Story = {
  name: "ラベルの文字が折り返す",
  args: { children: "利用規約とプライバシーポリシーに同意し、サービスからのお知らせをメールで受け取る" },
  decorators: [Story => <div className="w-60">{Story()}</div>],
};

// 複数行の文章の横に置くときは、アイコンと同じく、1行目の高さの枠（h-lh）に入れて1行目に揃える（docs/layout/alignment.md の並びの揃え）。
// 押せる範囲は見えない領域で44pxに広がるので、項目の上下に余白（py-4）を取り、隣の項目に重ねない
export const WithMultilineText: Story = {
  name: "複数行の文章の横に置く",
  render: () => (
    <ul className="divide-y">
      {rows.map(r => (
        <li key={r.id} className="flex items-start gap-4 py-4 pl-4 text-sm leading-tight">
          <span className="flex h-lh items-center">
            <Checkbox aria-labelledby={`row-${r.id}-title`} />
          </span>
          <div>
            <p id={`row-${r.id}-title`}>{r.title}</p>
            <p className="text-muted-foreground">{r.folder}</p>
          </div>
        </li>
      ))}
    </ul>
  ),
};
