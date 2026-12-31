import { defineConfig } from "vitest/config";

// コンポーネントの振る舞いのテストと、部品で共通に使う関数（lib/）のテストと、画面の見本（playground/screens/）の振る舞いのテストと、リントの判定のテスト（test/）。ブラウザの代わりに jsdom で描く
export default defineConfig({
  test: {
    environment: "jsdom",
    // jsdom を、テストのファイルごとではなく、並べて動かすワーカーごとに1回だけ作る。既定の forks では、時間の半分を jsdom を作るのに使う。
    // ファイルごとの分け隔て（グローバルの変数、モジュール）は、既定と同じく保つ
    pool: "vmThreads",
    globals: true,
    include: ["components/**/*.test.tsx", "lib/**/*.test.ts", "playground/*/src/**/*.test.tsx", "test/**/*.test.mjs"],
  },
});
