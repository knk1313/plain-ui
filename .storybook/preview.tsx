import type { Preview } from "@storybook/react-vite";
import { useEffect, useState, type ReactNode } from "react";
import "./preview.css";

// ストーリーを描く前に、URL の # の後ろを決める。# の後ろで画面を切り替える見本のページを、決まった画面から開く。
// 描き直しのたびではなく、ストーリーを開いたときに1回だけ決める（開いた後に画面の中で移った先を、ツールバーの切り替えで戻さない）
function InitialHash({ hash, children }: { hash: string; children: ReactNode }) {
  useState(() => history.replaceState(history.state, "", `${location.pathname}${location.search}#${hash}`));
  return children;
}

// 幅を選ぶ。見本のページの決まりと同じく、768px以上の幅（1280px）と、768px未満の幅（390px）で確かめる
const viewports = {
  desktop: { name: "1280px", styles: { width: "1280px", height: "800px" }, type: "desktop" },
  mobile: { name: "390px", styles: { width: "390px", height: "844px" }, type: "mobile" },
} as const;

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
      // 見本のページのように画面全体を描くストーリーは、parameters の padding: false で周りの余白を外す
      const story = (
        <div className={context.parameters.padding === false ? "font-sans" : "p-4 font-sans"}>
          <Story />
        </div>
      );
      // parameters の hash で、URL の # の後ろを決めてから描く（見本のページの、# の後ろに状態を持つ画面）
      const hash = context.parameters.hash as string | undefined;
      return hash === undefined ? story : <InitialHash hash={hash}>{story}</InitialHash>;
    },
  ],
  parameters: {
    // 地色はトークンで塗るので、Storybook の背景の切り替えは使わない
    backgrounds: { disable: true },
    layout: "fullscreen",
    // 見本のページは部品の後ろに置き、画面を使う順（一覧、詳細、フォーム、ゴミ箱）に並べる。ほかは読み込んだ順のまま
    options: {
      storySort: { order: ["*", "見本のページ", ["ドキュメント管理", ["一覧", "詳細", "フォーム", "ゴミ箱"], "チャット"]] },
    },
    // ツールバーの幅の切り替え
    viewport: { options: viewports },
  },
};

export default preview;
