import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { decorators, parameters } from "./page.js";

// ゴミ箱と、まとめての操作。選んだ状態と確認のダイアログは、play でチェックボックスとボタンを押して出す
const meta = {
  title: "見本のページ/ドキュメント管理/ゴミ箱",
  component: App,
  decorators,
  parameters: { ...parameters, hash: "/trash" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "ゴミ箱" };

// 2件を選ぶ。表（768px以上）と縦並びの一覧（768px未満）のうち、隠れている方は role で探す対象にならないので、見えている方を押す
async function selectTwo({ canvas, userEvent }: Parameters<NonNullable<Story["play"]>>[0]) {
  for (const title of ["使わなくなったリリースの手順", "障害の振り返り（書きかけ）"]) {
    await userEvent.click(canvas.getByRole("checkbox", { name: `「${title}」を選ぶ` }));
  }
}

export const Selected: Story = {
  name: "選択中",
  play: async context => {
    await selectTwo(context);
    await context.canvas.findByText("2件を選択中");
  },
};

// 完全な削除は取り消せないので、件数を書いた確認のダイアログを出す
export const Confirm: Story = {
  name: "完全に削除する前の確認",
  play: async context => {
    await selectTwo(context);
    await context.userEvent.click(context.canvas.getByRole("button", { name: "完全に削除する" }));
    await context.canvas.findByRole("alertdialog", { name: "2件のドキュメントを完全に削除しますか？" });
  },
};

// ゴミ箱を空にする（全件への操作）も取り消せないので、ゴミ箱のすべてが対象だと分かる、件数を書いた確認のダイアログを出す
export const EmptyConfirm: Story = {
  name: "ゴミ箱を空にする前の確認",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ゴミ箱を空にする" }));
    await canvas.findByRole("alertdialog", { name: "ゴミ箱の6件のドキュメントをすべて完全に削除しますか？" });
  },
};
