import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { loadCsf } from "storybook/internal/csf-tools";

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

test("画面の見本へのリンクは、単独で開く画面の見本のアプリ（screens/）の各画面を指す", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "リンクは幅で変わらないので、1つの幅だけで確かめる");
  await open(page, "theme=light");
  const hrefs = await page.locator('a[href^="/screens/"]').evaluateAll(nodes => nodes.map(node => node.getAttribute("href")!));
  expect(hrefs).toHaveLength(6);
  // 画面の見本の App（playground/screens/src/App.tsx）が開ける画面の # の後ろ。画面の名前を変えて、リンクが切れたら落とす
  for (const href of hrefs) {
    expect(href).toMatch(/^\/screens\/#\/(dashboard\/(home|money|marketing|people)|board|chat|agents|image|profile\/(person|ai))$/);
  }
});

// Storybook に載るストーリーの id。.storybook/main.ts の stories と同じファイルを、Storybook と同じ読み方（CSF）で読む
function storyIds(): Set<string> {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".stories.tsx")) files.push(path);
    }
  };
  walk(join(root, "components"));
  for (const name of readdirSync(join(root, "playground"))) {
    const dir = join(root, "playground", name, "stories");
    try {
      for (const file of readdirSync(dir)) if (file.endsWith(".stories.tsx")) files.push(join(dir, file));
    } catch {
      // stories/ を持たない見本（landing など）は飛ばす
    }
  }
  const ids = new Set<string>();
  for (const file of files) {
    const csf = loadCsf(readFileSync(file, "utf8"), { fileName: file, makeTitle: title => title }).parse();
    for (const story of csf.stories) ids.add(story.id);
  }
  return ids;
}

test("カードのリンクの先のストーリーが、Storybook にある", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "リンクは幅で変わらないので、1つの幅だけで確かめる");
  await open(page, "theme=light");
  const hrefs = await page.locator('a[href*="storybook/?path=/story/"]').evaluateAll(nodes => nodes.map(node => node.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThanOrEqual(10);
  const ids = storyIds();
  // ストーリーの title や export の名前を変えて、リンクが切れたら落とす
  const missing = hrefs.map(href => decodeURIComponent(href.replace(/^.*\?path=\/story\//, ""))).filter(id => !ids.has(id));
  expect(missing).toEqual([]);
});

test("以前の Storybook の URL（?path=）で開いたら、今の Storybook へ送る", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "幅で変わらないので、1つの幅だけで確かめる");
  await page.goto("/?path=/story/表-datatable--default");
  await page.waitForURL(url => url.pathname === "/storybook/");
  expect(new URL(page.url()).searchParams.get("path")).toBe("/story/表-datatable--default");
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

test("サイドバーのカードのメニューは、ページをスクロールしても画面に貼り付かない", async ({ page }, info) => {
  test.skip(info.project.name !== "landing-desktop", "区画を出すのは768px以上だけ");
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "見本のメニュー" });
  // メニューの上端を画面の上端に合わせてから、さらに下へ送る。貼り付くと、上端が 0 に残る
  await nav.evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.mouse.wheel(0, 60);
  await expect.poll(() => nav.evaluate(element => element.getBoundingClientRect().top)).toBeLessThan(-40);
});
