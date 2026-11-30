import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import "./preview.css";

const preview: Preview = {
  // ツールバーで、ライトとダークを切り替える。OS を選ぶと data-theme を外し、OS の設定に従う
  globalTypes: {
    theme: {
      description: "モード",
      toolbar: {
        title: "モード",
        icon: "mirror",
        items: [
          { value: "os", title: "OSの設定" },
          { value: "light", title: "ライト" },
          { value: "dark", title: "ダーク" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "os" },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme as string;
      useEffect(() => {
        const root = document.documentElement;
        if (theme === "light" || theme === "dark") root.dataset.theme = theme;
        else delete root.dataset.theme;
      }, [theme]);
      return (
        <div className="p-4 font-sans">
          <Story />
        </div>
      );
    },
  ],
  parameters: {
    // 地色はトークンで塗るので、Storybook の背景の切り替えは使わない
    backgrounds: { disable: true },
    layout: "fullscreen",
  },
};

export default preview;
