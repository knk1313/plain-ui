import type { Preview } from "@storybook/react-vite";
import { useEffect } from "react";
import "./preview.css";

const preview: Preview = {
  // ツールバーで、ライトとダークを切り替える。OS を選ぶと data-theme を外し、OS の設定に従う。
  // アクセントの色も切り替える。白黒を選ぶと data-accent を外す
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
    accent: {
      description: "アクセントの色",
      toolbar: {
        title: "アクセント",
        icon: "paintbrush",
        items: [
          { value: "mono", title: "白黒" },
          { value: "blue", title: "ブルー" },
          { value: "purple", title: "パープル" },
          { value: "green", title: "グリーン" },
          { value: "red", title: "レッド" },
          { value: "orange", title: "オレンジ" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "os", accent: "mono" },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme as string;
      const accent = context.globals.accent as string;
      useEffect(() => {
        const root = document.documentElement;
        if (theme === "light" || theme === "dark") root.dataset.theme = theme;
        else delete root.dataset.theme;
      }, [theme]);
      useEffect(() => {
        const root = document.documentElement;
        if (accent && accent !== "mono") root.dataset.accent = accent;
        else delete root.dataset.accent;
      }, [accent]);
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
