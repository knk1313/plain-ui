import { defineConfig, devices } from "@playwright/test";

// 型の検査（playground/document-manager/tsconfig.json）は Node の型を読まないので、使う process.env の形だけをここで宣言する
declare const process: { env: Record<string, string | undefined> };

// Storybook の部品を描いて確かめる。pnpm screenshot:components でスクリーンショットを screenshots/components/ に書き出し、
// pnpm check:alignment でアイコンと文字の縦のずれと、ボタンの文言の折り返しを測る
// 先に storybook-static/ へビルドしておく（どちらのコマンドもビルドしてから動かす）
// 初めて使うときは、pnpm exec playwright install chromium でブラウザを入れる
// 環境変数で、配るポート（PW_STORYBOOK_PORT、既定は 6007）と、使うブラウザ（PW_CHROME_PATH、既定は Playwright の Chromium）を変えられる
const port = readPort("PW_STORYBOOK_PORT", 6007);
const executablePath = process.env.PW_CHROME_PATH || undefined;

export default defineConfig({
  testDir: ".storybook/e2e",
  // ストーリーごとのテストは互いに関わらないので、同じファイルの中のテストも並列に流す
  fullyParallel: true,
  outputDir: "test-results",
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1280, height: 800 },
    launchOptions: { executablePath },
  },
  webServer: {
    // ビルドした storybook-static/ を、そのまま配る
    command: `vite preview --outDir storybook-static --port ${port} --strictPort`,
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
