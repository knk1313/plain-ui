import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { ImageLoader } from "../image-loader/ImageLoader.js";
import { ImageError } from "./ImageError.js";

const meta = {
  title: "通知と状態/ImageError",
  component: ImageError,
  args: {
    message: "混み合っているため、生成できませんでした。少し待ってから、もう一度生成してください。",
    onRetry: fn(),
    className: "aspect-square w-80",
  },
} satisfies Meta<typeof ImageError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "生成できなかった" };

// 横長の画像。生成中の ImageLoader と同じ大きさを className で渡す
export const Wide: Story = { name: "横長の画像", args: { className: "aspect-video w-full max-w-xl" } };

// 4枚を並べて生成し、1枚だけ失敗した。失敗した場所だけを置き換え、ほかの画像の並びを崩さない
export const InGrid: Story = {
  name: "並べて生成した中の1枚",
  render: args => (
    <ul aria-label="生成している画像" className="grid max-w-xl grid-cols-2 gap-2">
      {[35, 60, null, 90].map((value, index) => (
        <li key={index}>
          {value === null ? (
            <ImageError
              label={`${index + 1}枚目の画像を生成できませんでした`}
              message="時間内に生成が終わりませんでした。もう一度生成してください。"
              onRetry={args.onRetry}
              className="aspect-square w-full"
            />
          ) : (
            <ImageLoader progress={value} label={`${index + 1}枚目の画像を生成しています`} className="aspect-square w-full" />
          )}
        </li>
      ))}
    </ul>
  ),
};
