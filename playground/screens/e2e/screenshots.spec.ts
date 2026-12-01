import { expect, test, type Page, type TestInfo } from "@playwright/test";

// 画面の見本（#165）の6画面を、ライトとダークで撮る。撮った画像は screenshots/screens/<幅>/<画面>-<モード>.png に置く。
// 画面は URL の # の後ろで開く（src/router.ts）。日付の出る画面があるので、ページの時計を決まった日時にしてから開く

const themes = ["light", "dark"] as const;

// 撮る画面。name は画像のファイル名、hash は開く URL の # の後ろ、heading は開けたことを確かめる h1
const screens = [
  { name: "dashboard", hash: "/dashboard/home", heading: "ホーム" },
  { name: "board", hash: "/board", heading: "プロジェクトのボード" },
  { name: "profile", hash: "/profile/person", heading: "青木 遥" },
  { name: "chat-start", hash: "/chat", heading: "何について話しますか" },
  { name: "agents", hash: "/agents", heading: "冬のキャンペーンの準備" },
  { name: "image", hash: "/image", heading: "画像の生成" },
];

async function open(page: Page, hash: string, theme: (typeof themes)[number]) {
  await page.clock.install({ time: new Date(2026, 11, 1, 10, 0) });
  await page.goto(`/?theme=${theme}#${hash}`);
  // 書体を読み込んでから撮る。読み込む前に撮ると、別の書体で描かれる
  await page.evaluate(() => document.fonts.ready);
}

async function shot(page: Page, name: string, info: TestInfo) {
  const width = info.project.name.replace(/^screens-/, "");
  await page.screenshot({ path: `screenshots/screens/${width}/${name}.png`, fullPage: true, animations: "disabled" });
}

for (const screen of screens) {
  for (const theme of themes) {
    test(`${screen.heading}（${theme}）`, async ({ page }, info) => {
      await open(page, screen.hash, theme);
      await expect(page.getByRole("heading", { level: 1, name: screen.heading })).toBeVisible();
      await shot(page, `${screen.name}-${theme}`, info);
    });
  }
}

test("メニューから別の画面へ移る", async ({ page }, info) => {
  await open(page, "/dashboard/home", "light");
  // 768px以上は Sidebar の区画から、768px未満は Header のドロワーから選ぶ
  if (info.project.use.hasTouch) await page.getByRole("button", { name: "メニューを開く" }).click();
  const menu = info.project.use.hasTouch ? page.getByRole("dialog") : page.getByRole("navigation", { name: "メニュー" });
  await menu.getByRole("link", { name: "プロジェクトのボード" }).click();
  await expect(page).toHaveURL(/#\/board$/);
  await expect(page.getByRole("heading", { level: 1, name: "プロジェクトのボード" })).toBeVisible();
  // ドロワーは、項目を選んだら閉じる
  await expect(page.getByRole("dialog")).toBeHidden();
});
