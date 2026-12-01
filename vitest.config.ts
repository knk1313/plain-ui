import { defineConfig } from "vitest/config";

// コンポーネントの振る舞いのテストと、部品で共通に使う関数（lib/）のテストと、画面の見本（playground/screens/）の振る舞いのテスト。ブラウザの代わりに jsdom で描く
export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    include: ["components/**/*.test.tsx", "lib/**/*.test.ts", "playground/*/src/**/*.test.tsx"],
  },
});
