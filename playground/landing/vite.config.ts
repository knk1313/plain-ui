import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 公開するサイトのランディングページ。pnpm dev:landing で開き、pnpm build:landing で site/ にビルドする
export default defineConfig(({ command }) => ({
  // リポジトリのルートから動かす
  root: "playground/landing",
  // GitHub Pages のサイトはプロジェクトのページなので、公開するパスの頭に /plain-ui/ が付く。開発のサーバーでは / のまま開く
  base: command === "build" ? "/plain-ui/" : "/",
  plugins: [react(), tailwindcss()],
  // Storybook は、同じ成果物の site/storybook/ に、この後でビルドする（.github/workflows/storybook.yml）
  build: { outDir: "../../site", emptyOutDir: true },
}));
