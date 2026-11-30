import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// 見た目を確かめる見本のページ。pnpm dev で開く
export default defineConfig({
  // pnpm dev はリポジトリのルートから動かす
  root: "playground",
  plugins: [react(), tailwindcss()],
});
