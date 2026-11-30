import { expect, test, type Page } from "@playwright/test";

// 見本のページの画面を、ライトとダークで撮る。撮った画像は screenshots/document-manager/<幅>/<画面>-<モード>.png に置く

const themes = ["light", "dark"] as const;

async function open(page: Page, hash: string, theme: (typeof themes)[number]) {
  await page.goto(`/?theme=${theme}#${hash}`);
  // 書体を読み込んでから撮る。読み込む前に撮ると、別の書体で描かれる
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("main")).toBeVisible();
}

async function shot(page: Page, name: string, project: string) {
  await page.screenshot({ path: `screenshots/document-manager/${project}/${name}.png`, fullPage: true });
}

for (const theme of themes) {
  test(`ドキュメントの一覧（${theme}）`, async ({ page }, info) => {
    await open(page, "/documents", theme);
    await expect(page.getByRole("heading", { level: 1, name: "ドキュメント" })).toBeVisible();
    await shot(page, `list-${theme}`, info.project.name);
  });

  test(`ドキュメントの詳細（${theme}）`, async ({ page }, info) => {
    await open(page, "/documents/42", theme);
    await expect(page.getByRole("heading", { level: 1, name: "週次の定例の議事録" })).toBeVisible();
    await shot(page, `detail-${theme}`, info.project.name);
  });
}

test("一覧の状態（読み込み中、0件、取得の失敗）", async ({ page }, info) => {
  await open(page, "/documents", "light");
  for (const [label, name] of [["読み込み中", "loading"], ["0件", "empty"], ["取得の失敗", "error"]] as const) {
    await page.getByRole("button", { name: label }).click();
    await shot(page, `list-${name}-light`, info.project.name);
  }
});

test("入力のエラー", async ({ page }, info) => {
  await open(page, "/documents/42", "light");
  await page.getByLabel("タイトル").fill("");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("タイトルを入力してください。")).toBeVisible();
  // エラーのある入力欄にフォーカスが移っている
  await expect(page.getByLabel("タイトル")).toBeFocused();
  await shot(page, "detail-error-light", info.project.name);
});

test("メニューを開いた状態（768px未満）", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "メニューのボタンは768px未満だけに出る");
  await open(page, "/documents", "light");
  await page.getByRole("button", { name: "メニューを開く" }).click();
  await shot(page, "menu-open-light", info.project.name);
  // 項目を選んだら閉じる
  await page.getByRole("banner").getByRole("link", { name: "ゴミ箱" }).click();
  await expect(page.getByRole("button", { name: "メニューを開く" })).toHaveAttribute("aria-expanded", "false");
});

test("本文へ移動のリンク", async ({ page }, info) => {
  await open(page, "/documents", "light");
  // ふだんは見えず、Tabキーを1回押すとフォーカスが移って見える
  const link = page.getByRole("link", { name: "本文へ移動" });
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await shot(page, "skip-link-light", info.project.name);
  // 押すと、画面を変えずに本文へフォーカスが移る
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(page).toHaveURL(/#\/documents$/);
});
