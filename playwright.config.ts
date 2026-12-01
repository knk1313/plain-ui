import { defineConfig, devices } from "@playwright/test";

// 型の検査（playground/*/tsconfig.json）は Node の型を読まないので、使う process.env の形だけをここで宣言する
declare const process: { env: Record<string, string | undefined> };

// 見本のページのスクリーンショットを撮る。pnpm screenshot で、screenshots/<見本>/<幅>/ に書き出す
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
// 環境変数で、開くポート（ドキュメントを管理するアプリは PW_PLAYGROUND_PORT、既定は 5174。チャットアプリは PW_CHAT_PORT、既定は 5175。
// ランディングページは PW_LANDING_PORT、既定は 5176。画面の見本は PW_SCREENS_PORT、既定は 5177）と、
// 使うブラウザ（PW_CHROME_PATH、既定は Playwright の Chromium）を変えられる
const port = readPort("PW_PLAYGROUND_PORT", 5174);
const chatPort = readPort("PW_CHAT_PORT", 5175);
const landingPort = readPort("PW_LANDING_PORT", 5176);
const screensPort = readPort("PW_SCREENS_PORT", 5177);
const executablePath = process.env.PW_CHROME_PATH || undefined;

const desktop = { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } };
// 768px未満の縦並びの一覧と、ボタンで開くメニューやドロワーを確かめる
const mobile = { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true };

export default defineConfig({
  outputDir: "test-results",
  reporter: "list",
  // 各 project の use は、ここの launchOptions を上書きしない（devices の値に launchOptions はない）
  use: { launchOptions: { executablePath } },
  // チャットアプリ、ランディングページ、画面の見本の project は、名前から「chat-」「landing-」「screens-」を外した desktop、mobile を、画像を置くディレクトリの名前に使う
  projects: [
    { name: "desktop", testDir: "playground/document-manager/e2e", use: { ...desktop, baseURL: `http://localhost:${port}` } },
    { name: "mobile", testDir: "playground/document-manager/e2e", use: { ...mobile, baseURL: `http://localhost:${port}` } },
    { name: "chat-desktop", testDir: "playground/chat/e2e", use: { ...desktop, baseURL: `http://localhost:${chatPort}` } },
    { name: "chat-mobile", testDir: "playground/chat/e2e", use: { ...mobile, baseURL: `http://localhost:${chatPort}` } },
    { name: "landing-desktop", testDir: "playground/landing/e2e", use: { ...desktop, baseURL: `http://localhost:${landingPort}` } },
    { name: "landing-mobile", testDir: "playground/landing/e2e", use: { ...mobile, baseURL: `http://localhost:${landingPort}` } },
    { name: "screens-desktop", testDir: "playground/screens/e2e", use: { ...desktop, baseURL: `http://localhost:${screensPort}` } },
    { name: "screens-mobile", testDir: "playground/screens/e2e", use: { ...mobile, baseURL: `http://localhost:${screensPort}` } },
  ],
  webServer: [
    {
      command: `pnpm dev:document-manager --port ${port} --strictPort`,
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm dev:chat --port ${chatPort} --strictPort`,
      url: `http://localhost:${chatPort}`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm dev:landing --port ${landingPort} --strictPort`,
      url: `http://localhost:${landingPort}`,
      reuseExistingServer: false,
    },
    {
      command: `pnpm dev:screens --port ${screensPort} --strictPort`,
      url: `http://localhost:${screensPort}`,
      reuseExistingServer: false,
    },
  ],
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
