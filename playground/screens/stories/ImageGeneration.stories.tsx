import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";

// 画面の見本（#165）の、AI の画像の生成。使える量の上限、作りたい画像のフォーム、生成した画像の並びを置く。
// 画像は架空の図形の SVG で、実在の写真は使わない
const meta = {
  title: "見本のページ/画像の生成",
  component: App,
  parameters: { padding: false, hash: "/image" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "生成した画像" };

// 生成中。生成した後の画像と同じ大きさの場所に、画像ローダーで進んだ割合を示す。進みは止めてある
export const Generating: Story = {
  name: "生成中",
  args: {
    imageJobs: {
      prompt: "雪の積もった街の、夜の明かり",
      jobs: [
        { id: "story-1", index: 1, progress: 60 },
        { id: "story-2", index: 2, progress: 40 },
      ],
    },
  },
};

// 2枚を頼み、2枚目の生成に失敗した。失敗した場所に、生成中と同じ大きさで理由と「もう一度生成する」を置く。
// 進みは止めてあり、「もう一度生成する」を押すと、2枚目を同じ指示で生成し直し、1枚目と一緒に進む
export const Failed: Story = {
  name: "生成に失敗した",
  args: {
    imageJobs: {
      prompt: "雪の積もった街の、夜の明かり",
      jobs: [
        { id: "story-1", index: 1, progress: 60 },
        { id: "story-2", index: 2, progress: 40, error: "混み合っているため、生成できませんでした。少し待ってから、もう一度生成してください。" },
      ],
    },
  },
};

// 作りたい画像を書かずに送った。入力欄の下に、どう直せばよいかを出す
export const Invalid: Story = {
  name: "入力のエラー",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "生成する" }));
  },
};
