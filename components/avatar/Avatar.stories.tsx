import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar } from "./Avatar.js";

// 見本の写真の代わりの画像。ネットワークに頼らずに撮れるように、data URL で持つ
const photo =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="hsl(200 40% 75%)"/><circle cx="40" cy="32" r="14" fill="hsl(30 40% 85%)"/><path d="M12 80c4-18 16-26 28-26s24 8 28 26z" fill="hsl(220 30% 40%)"/></svg>',
  );

const sizes = ["sm", "md", "lg"] as const;

const meta = {
  title: "表示/Avatar",
  component: Avatar,
  args: { name: "山田 太郎", size: "md" },
  argTypes: { size: { control: "select", options: sizes } },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithImage: Story = { name: "画像", args: { src: photo } };
export const Initials: Story = { name: "画像がないときは頭文字（日本語の名前）" };
export const LatinInitials: Story = { name: "画像がないときは頭文字（日本語でない名前）", args: { name: "Taro Yamada" } };
export const Broken: Story = { name: "画像を読み込めないときは頭文字", args: { src: "/not-found.png" } };

export const AllSizes: Story = {
  name: "すべての大きさ",
  render: args => (
    <div className="flex items-center gap-4">
      {sizes.map(size => (
        <div key={size} className="flex items-center gap-2">
          <Avatar {...args} size={size} src={photo} />
          <Avatar {...args} size={size} />
          <Avatar {...args} size={size} name="Taro Yamada" />
        </div>
      ))}
    </div>
  ),
};

export const WithName: Story = {
  name: "隣に名前があるときは読み上げから外す",
  render: args => (
    <div className="flex items-center gap-2">
      <Avatar {...args} size="sm" decorative />
      <span className="text-sm">{args.name}</span>
    </div>
  ),
};
