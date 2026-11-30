import { defineConfig, devices } from "@playwright/test";

// Storybook の部品のスクリーンショットを撮る。pnpm screenshot:components で、screenshots/components/ に書き出す
// 先に storybook-static/ へビルドしておく（pnpm screenshot:components はビルドしてから撮る）
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
const port = 6007;

export default defineConfig({
  testDir: ".storybook/e2e",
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
