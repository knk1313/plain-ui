import { defineConfig } from "vitest/config";

// コンポーネントの振る舞いのテスト。ブラウザの代わりに jsdom で描く
export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    include: ["components/**/*.test.tsx"],
  },
});
