import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { decorators, parameters } from "./page.js";

// ドキュメントの作成と編集のフォーム。送信のエラーと保存の失敗は、play で送信して出す（docs/form/ の決まり）
const meta = {
  title: "見本のページ/ドキュメント管理/フォーム",
  component: App,
  decorators,
  parameters: { ...parameters, hash: "/documents/new" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = { name: "作成" };

export const Edit: Story = {
  name: "編集",
  parameters: { hash: "/documents/42/edit" },
};

// 2つ以上のエラーは、件数と各入力欄へのリンクをまとめて出し、最初のエラーの入力欄へフォーカスを移す
export const SubmitErrors: Story = {
  name: "送信のエラー",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "作成する" }));
    await canvas.findByText("2件の入力を直してください。");
  },
};

// 失敗しても入力を消さず、フォームの上にバナーを出す
export const SaveFailed: Story = {
  name: "保存の失敗",
  parameters: { hash: "/documents/42/edit" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText("保存に失敗させる"));
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));
    await canvas.findByText("保存できませんでした。時間をおいてもう一度保存してください。", undefined, { timeout: 3000 });
  },
};
