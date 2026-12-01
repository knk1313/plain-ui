import { expect, test, type Page, type TestInfo } from "@playwright/test";

// ランディングページの画面を、ライトとダークで撮る。撮った画像は screenshots/landing/<幅>/<画面>-<モード>.png に置く。
// タスクの期限、カレンダーの今日、知らせの経過時間は開いた日から数えるので、ページの時計を決まった日時にしてから開く

const themes = ["light", "dark"] as const;

async function open(page: Page, query: string) {
  await page.clock.install({ time: new Date(2026, 11, 1, 10, 0) });
  await page.goto(`/?${query}`);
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
    await open(page, `theme=${theme}`);
    await shot(page, `landing-${theme}`, info);
  });
}

test("アクセントの色（ブルー）", async ({ page }, info) => {
  await open(page, "theme=light&accent=blue");
  await expect(page.getByLabel("アクセントの色")).toHaveValue("blue");
  await shot(page, "accent-blue-light", info);
});

test("モードとアクセントの色を切り替える", async ({ page }) => {
  await open(page, "theme=light");
  await page.getByRole("radio", { name: "ダーク" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("アクセントの色").selectOption("green");
  await expect(page.locator("html")).toHaveAttribute("data-accent", "green");
  // 白黒に戻すと、data-accent を外す
  await page.getByLabel("アクセントの色").selectOption("mono");
  await expect(page.locator("html")).not.toHaveAttribute("data-accent", /.*/);
});

test("各カードから、部品の Storybook のページへリンクする", async ({ page }) => {
  await open(page, "theme=light");
  const links = page.getByRole("link", { name: "DataTable", exact: true });
  await expect(links).toHaveAttribute("href", /^\/storybook\/\?path=\/story\/表-datatable--default$/);
  // 見本のカードは、どれも Storybook へのリンクを持つ
  const cards = page.locator("p", { hasText: "Storybookで見る：" });
  expect(await cards.count()).toBeGreaterThanOrEqual(10);
});

test("390pxでは、カードを1列に並べる", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-mobile", "768px未満だけの並び");
  await open(page, "theme=light");
  const boxes = await page.locator("p", { hasText: "Storybookで見る：" }).evaluateAll(nodes =>
    nodes.map(node => node.parentElement!.getBoundingClientRect().left),
  );
  expect(new Set(boxes).size).toBe(1);
  // 横にはみ出さない
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
