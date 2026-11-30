import { defineConfig, devices } from "@playwright/test";

// ドキュメントを管理するアプリの見本のページのスクリーンショットを撮る。pnpm screenshot で、screenshots/ に書き出す
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
const port = 5174;

export default defineConfig({
  testDir: "playground/document-manager/e2e",
  outputDir: "test-results",
  reporter: "list",
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    // 768px未満の縦並びの一覧と、ボタンで開くメニューを確かめる
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: `pnpm dev:document-manager --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
