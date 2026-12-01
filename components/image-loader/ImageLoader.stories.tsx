import type { Meta, StoryObj } from "@storybook/react-vite";
import { ImageLoader } from "./ImageLoader.js";

const meta = {
  title: "通知と状態/ImageLoader",
  component: ImageLoader,
  args: { progress: 40, className: "aspect-square w-80" },
} satisfies Meta<typeof ImageLoader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "進んだ割合" };

// 進んだ割合がまだ分からない間は、値なしのプログレスにする。明滅は、動きを減らす設定では止まる
export const Indeterminate: Story = { name: "割合がまだ分からない", args: { progress: undefined, label: "生成の準備をしています" } };

// 横長の画像。生成した後の画像と同じ大きさを className で渡す
export const Wide: Story = { name: "横長の画像", args: { progress: 75, className: "aspect-video w-full max-w-xl" } };

// 4枚を並べて生成する
export const Grid: Story = {
  name: "並べて生成する",
  render: () => (
    <ul aria-label="生成している画像" className="grid max-w-xl grid-cols-2 gap-2">
      {[10, 35, 60, 90].map((value, index) => (
        <li key={index}>
          <ImageLoader progress={value} label={`${index + 1}枚目の画像を生成しています`} className="aspect-square w-full" />
        </li>
      ))}
    </ul>
  ),
};
