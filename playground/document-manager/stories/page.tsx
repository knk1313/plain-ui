import { useState, type ReactNode } from "react";
import type { Decorator } from "@storybook/react-vite";
import { ToastProvider } from "../../../components/index.js";
import { resetData } from "../src/data.js";

// 見本のページ（ドキュメントを管理するアプリ）のストーリーで共通に使う設定。
// 画面は playground/document-manager/src/ の App をそのまま描き、開く画面は parameters の hash（URL の # の後ろ）で決める

// ストーリーを開いたときに1回だけ、見本のデータを最初の状態に戻す。前のストーリーで消したり作ったりしたものを持ち越さない
function FreshData({ children }: { children: ReactNode }) {
  useState(resetData);
  return children;
}

// main.tsx と同じく、トーストの置き場所で包む
export const decorators: Decorator[] = [
  Story => (
    <FreshData>
      <ToastProvider>
        <Story />
      </ToastProvider>
    </FreshData>
  ),
];

// 画面全体を描くので、ストーリーの周りの余白を外す
export const parameters = { padding: false };
