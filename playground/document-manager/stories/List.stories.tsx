import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { decorators, parameters } from "./page.js";

// ドキュメントの一覧。検索、絞り込み、並べ替え、ページは URL の # の後ろのクエリに持つので、parameters の hash で渡す。
// 読み込み中、0件、取得の失敗は、画面の「見本の状態」の切り替えを play で押して出す
const meta = {
  title: "見本のページ/ドキュメント管理/一覧",
  component: App,
  decorators,
  parameters: { ...parameters, hash: "/documents" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;
type Context = Parameters<NonNullable<Story["play"]>>[0];

// 「見本の状態」の切り替えを押す。userEvent で押すとフォーカスの枠が出るので、撮った画像に枠を残さないように、押した後にフォーカスを外す
async function showView({ getByRole }: Context["canvas"], userEvent: Context["userEvent"], name: string) {
  const button = getByRole("button", { name });
  await userEvent.click(button);
  button.blur();
}

export const Loaded: Story = { name: "読み込んだ後" };

export const Loading: Story = {
  name: "読み込み中",
  play: async ({ canvas, userEvent }) => {
    await showView(canvas, userEvent, "読み込み中");
  },
};

export const Empty: Story = {
  name: "0件",
  play: async ({ canvas, userEvent }) => {
    await showView(canvas, userEvent, "0件");
  },
};

export const Failed: Story = {
  name: "取得の失敗",
  play: async ({ canvas, userEvent }) => {
    await showView(canvas, userEvent, "取得の失敗");
  },
};

// URL から開くと、同じ一覧になる（docs/list/paging.md の「一覧の状態とURL」）
export const Filtered: Story = {
  name: "絞り込みとページ",
  parameters: { hash: "/documents?status=draft&per_page=25&page=2" },
};

// 0件のときは、検索と絞り込みを残し、条件を外す操作を置く
export const NoMatch: Story = {
  name: "検索の結果が0件",
  parameters: { hash: "/documents?q=存在しない語" },
};
