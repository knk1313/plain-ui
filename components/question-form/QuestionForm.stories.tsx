import type { Meta, StoryObj } from "@storybook/react-vite";
import { QuestionForm, type QuestionErrors, type QuestionSection } from "./QuestionForm.js";

// ドキュメントを管理するアプリの、使い心地のアンケート
const sections: QuestionSection[] = [
  {
    title: "使い方",
    questions: [
      {
        id: "frequency",
        type: "single",
        label: "ドキュメントの管理画面を、どのくらいの頻度で使いますか",
        required: true,
        options: [
          { value: "daily", label: "毎日" },
          { value: "weekly", label: "週に数回" },
          { value: "monthly", label: "月に数回" },
          { value: "rarely", label: "ほとんど使わない" },
        ],
      },
      {
        id: "features",
        type: "multiple",
        label: "よく使う機能を、すべて選択してください",
        required: true,
        options: [
          { value: "share", label: "共有" },
          { value: "search", label: "検索" },
          { value: "folder", label: "フォルダの整理" },
          { value: "history", label: "変更の履歴" },
        ],
      },
    ],
  },
  {
    title: "ご意見",
    questions: [
      { id: "improve", type: "text", label: "改善してほしいことを書いてください", required: true },
      { id: "other", type: "text", label: "そのほかのご意見" },
    ],
  },
];

const allRequired: QuestionSection[] = sections.map(section => ({
  ...section,
  questions: section.questions.map(question => ({ ...question, required: true })),
}));

const meta = {
  title: "操作と入力/QuestionForm",
  component: QuestionForm,
  args: {
    sections,
    submitLabel: "回答を送信する",
    pendingLabel: "送信中",
    onSubmit: async (): Promise<QuestionErrors | void> => {},
    className: "max-w-xl",
  },
} satisfies Meta<typeof QuestionForm>;

export default meta;
type Story = StoryObj<typeof meta>;

// 必須と任意が混ざるときは、必須の質問ごとに「（必須）」を付ける
export const Default: Story = {
  name: "まとめて答える",
};

// すべての質問が必須なら、先頭に1回だけ書き、質問ごとには付けない
export const AllRequired: Story = {
  name: "すべて必須",
  args: { sections: allRequired },
};

// 答えずに送ると、各質問の下にエラーを出し、2つ以上ならフォームの先頭にまとめを出す
export const SubmitErrors: Story = {
  name: "送信したときのエラー",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "回答を送信する" }));
  },
};

// 送信中は、ボタンにスピナーと文言を出し、2回目の送信を受け付けない
export const Pending: Story = {
  name: "送信中",
  args: { onSubmit: () => new Promise<QuestionErrors | void>(() => {}) },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "毎日" }));
    await userEvent.click(canvas.getByRole("checkbox", { name: "検索" }));
    await userEvent.type(canvas.getByRole("textbox", { name: /改善してほしいこと/ }), "検索を速くしてほしい");
    await userEvent.click(canvas.getByRole("button", { name: "回答を送信する" }));
  },
};

// 通信やサーバーの失敗は、入力を残したまま、フォームの先頭のバナーで伝える
export const Failed: Story = {
  name: "送信の失敗",
  args: { onSubmit: () => Promise.reject<QuestionErrors | void>(new Error("network")) },
  play: Pending.play,
};
