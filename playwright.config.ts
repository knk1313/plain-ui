import { defineConfig, devices } from "@playwright/test";

// 型の検査（playground/document-manager/tsconfig.json）は Node の型を読まないので、使う process.env の形だけをここで宣言する
declare const process: { env: Record<string, string | undefined> };

// ドキュメントを管理するアプリの見本のページのスクリーンショットを撮る。pnpm screenshot で、screenshots/ に書き出す
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
// 環境変数で、開くポート（PW_PLAYGROUND_PORT、既定は 5174）と、使うブラウザ（PW_CHROME_PATH、既定は Playwright の Chromium）を変えられる
const port = readPort("PW_PLAYGROUND_PORT", 5174);
const executablePath = process.env.PW_CHROME_PATH || undefined;

export default defineConfig({
  testDir: "playground/document-manager/e2e",
  outputDir: "test-results",
  reporter: "list",
  // 各 project の use は、ここの launchOptions を上書きしない（devices の値に launchOptions はない）
  use: { baseURL: `http://localhost:${port}`, launchOptions: { executablePath } },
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

// ポートの環境変数を読む。空なら既定の値を使い、1〜65535 の整数でなければ止める
function readPort(name: string, fallback: number): number {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} は 1〜65535 の整数にする（今の値：${value}）`);
  }
  return port;
}
