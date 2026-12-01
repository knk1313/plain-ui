import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// チャットアプリの見本のページ。pnpm dev:chat で開く
export default defineConfig({
  // リポジトリのルートから動かす
  root: "playground/chat",
  plugins: [react(), tailwindcss()],
});
