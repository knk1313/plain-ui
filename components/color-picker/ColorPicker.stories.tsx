import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ColorPicker, type AccentColor } from "./ColorPicker.js";

const meta = {
  title: "操作と入力/ColorPicker",
  component: ColorPicker,
  args: { legend: "アクセントの色", value: "mono", onChange: () => {} },
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

// 選んだ色を使う側で持つ。見本では、ルートの data-accent は変えない（ツールバーのアクセントと取り合わないため）
function Picker({ initial }: { initial: AccentColor }) {
  const [accent, setAccent] = useState<AccentColor>(initial);
  return <ColorPicker legend="アクセントの色" value={accent} onChange={setAccent} />;
}

export const Default: Story = { name: "白黒を選んでいる", render: () => <Picker initial="mono" /> };
export const Blue: Story = { name: "ブルーを選んでいる", render: () => <Picker initial="blue" /> };
