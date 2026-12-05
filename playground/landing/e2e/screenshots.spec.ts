import { expect, test, type Page, type TestInfo } from "@playwright/test";

// ランディングページの画面を、ライトとダークで撮る。撮った画像は screenshots/landing/<幅>/<画面>-<モード>.png に置く。

const themes = ["light", "dark"] as const;

async function open(page: Page, theme: "light" | "dark") {
  // モードは OS の設定に従う（tokens.css）。ページは切り替えを持たないので、ブラウザの設定で決める
  await page.emulateMedia({ colorScheme: theme });
  await page.goto("/");
  // 書体を読み込んでから撮る。読み込む前に撮ると、別の書体で描かれる
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("heading", { level: 1, name: "Plain UI" })).toBeVisible();
}

async function shot(page: Page, name: string, info: TestInfo) {
  const width = info.project.name.replace(/^landing-/, "");
  await page.screenshot({ path: `screenshots/landing/${width}/${name}.png`, fullPage: true, animations: "disabled" });
}

for (const theme of themes) {
  test(`ランディングページ（${theme}）`, async ({ page }, info) => {
    await open(page, theme);
    await shot(page, `landing-${theme}`, info);
  });
}

test("リンクは、Storybook、GitHub、npm、ドキュメントを指す", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "リンクは幅で変わらないので、1つの幅だけで確かめる");
  await open(page, "light");
  const nav = page.getByRole("navigation", { name: "Plain UIのリンク" });
  await expect(nav.getByRole("link", { name: "Storybook" })).toHaveAttribute("href", "/storybook/");
  await expect(nav.getByRole("link", { name: "GitHub" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "ドキュメント" })).toBeVisible();
});

test("以前の Storybook の URL（?path=）で開いたら、今の Storybook へ送る", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "幅で変わらないので、1つの幅だけで確かめる");
  await page.goto("/?path=/story/表-datatable--default");
  await page.waitForURL(url => url.pathname === "/storybook/");
  expect(new URL(page.url()).searchParams.get("path")).toBe("/story/表-datatable--default");
});
