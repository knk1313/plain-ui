import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 画面の見本（ダッシュボード、プロジェクトのボード、プロフィール、AIの画面）。pnpm dev:screens で開き、pnpm build:screens で site/screens/ にビルドする
export default defineConfig(({ command }) => ({
  // リポジトリのルートから動かす
  root: "playground/screens",
  // 公開するサイトの /plain-ui/screens/ に置く（.github/workflows/storybook.yml）。開発のサーバーでは / のまま開く
  base: command === "build" ? "/plain-ui/screens/" : "/",
  plugins: [react(), tailwindcss()],
  // ランディングページのビルド（site/ を空にしてから書く）の後でビルドするので、空にするのは site/screens/ だけにする
  build: { outDir: "../../site/screens", emptyOutDir: true },
}));
