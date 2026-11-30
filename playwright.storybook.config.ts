import { defineConfig, devices } from "@playwright/test";

// Storybook の部品を描いて確かめる。pnpm screenshot:components でスクリーンショットを screenshots/components/ に書き出し、
// pnpm check:alignment でアイコンと文字の縦のずれを測る
// 先に storybook-static/ へビルドしておく（どちらのコマンドもビルドしてから動かす）
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
const port = 6007;

export default defineConfig({
  testDir: ".storybook/e2e",
  // ストーリーごとのテストは互いに関わらないので、同じファイルの中のテストも並列に流す
  fullyParallel: true,
  outputDir: "test-results",
  reporter: "list",
  use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${port}`, viewport: { width: 1280, height: 800 } },
  webServer: {
    // ビルドした storybook-static/ を、そのまま配る
    command: `vite preview --outDir storybook-static --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
