import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// ドキュメントを管理するアプリの見本のページ。pnpm dev:document-manager で開く
export default defineConfig({
  // リポジトリのルートから動かす
  root: "playground/document-manager",
  plugins: [react(), tailwindcss()],
});
