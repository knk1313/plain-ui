import { expect, test, type Page } from "@playwright/test";

// 見本のページの画面を、ライトとダークで撮る。撮った画像は screenshots/document-manager/<幅>/<画面>-<モード>.png に置く

const themes = ["light", "dark"] as const;

async function open(page: Page, hash: string, theme: (typeof themes)[number]) {
  await page.goto(`/?theme=${theme}#${hash}`);
  // 書体を読み込んでから撮る。読み込む前に撮ると、別の書体で描かれる
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("main")).toBeVisible();
}

// ドロワーの出る動き（200ms）の途中で撮らないように、動きを終えた状態で撮る。
// ドロワーやダイアログは画面の高さに収まるので、開いた状態は fullPage を false にして、見えている範囲だけを撮る
async function shot(page: Page, name: string, project: string, { fullPage = true }: { fullPage?: boolean } = {}) {
  await page.screenshot({ path: `screenshots/document-manager/${project}/${name}.png`, fullPage, animations: "disabled" });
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

  test(`ドキュメントの作成（${theme}）`, async ({ page }, info) => {
    await open(page, "/documents/new", theme);
    await expect(page.getByRole("heading", { level: 1, name: "ドキュメントを作成する" })).toBeVisible();
    await shot(page, `form-new-${theme}`, info.project.name);
  });

  test(`ドキュメントの編集（${theme}）`, async ({ page }, info) => {
    await open(page, "/documents/42/edit", theme);
    await expect(page.getByRole("heading", { level: 1, name: "ドキュメントを編集する" })).toBeVisible();
    await shot(page, `form-edit-${theme}`, info.project.name);
  });

  test(`ゴミ箱（${theme}）`, async ({ page }, info) => {
    await open(page, "/trash", theme);
    await expect(page.getByRole("heading", { level: 1, name: "ゴミ箱" })).toBeVisible();
    await shot(page, `trash-${theme}`, info.project.name);
  });
}

test("一覧の状態（読み込み中、0件、取得の失敗）", async ({ page }, info) => {
  await open(page, "/documents", "light");
  for (const [label, name] of [["読み込み中", "loading"], ["0件", "empty"], ["取得の失敗", "error"]] as const) {
    await page.getByRole("button", { name: label }).click();
    await shot(page, `list-${name}-light`, info.project.name);
  }
});

test("一覧の状態を URL に持つ（検索、絞り込み、ページ）", async ({ page }, info) => {
  // URL から開くと、同じ一覧になる
  await open(page, "/documents?status=draft&per_page=25&page=2", "light");
  // 絞り込みの選択は、検索の隣（768px以上）と「絞り込み」のポップオーバー（768px未満）の2か所にあり、どちらも同じ値を読む
  for (const select of await page.getByLabel("状態", { exact: true }).all()) await expect(select).toHaveValue("draft");
  await expect(page.getByRole("list", { name: "かけている絞り込み" }).getByText("状態：下書き")).toBeVisible();
  await expect(page.getByText("41件中 26〜41件")).toBeVisible();
  await shot(page, "list-filtered-light", info.project.name);
  // 絞り込みを外すと、1ページ目に戻る（page をクエリから外す）
  await page.getByRole("button", { name: "「状態：下書き」の絞り込みを外す" }).click();
  await expect(page).toHaveURL(/#\/documents\?per_page=25$/);
  // 検索の語は、履歴に足さずに URL を置き換える
  await page.getByRole("searchbox", { name: "ドキュメントを検索" }).fill("リリース");
  await expect(page).toHaveURL(/q=%E3%83%AA%E3%83%AA%E3%83%BC%E3%82%B9/);
  await page.goBack();
  await expect(page).toHaveURL(/status=draft&per_page=25&page=2$/);
});

test("検索の結果が0件", async ({ page }, info) => {
  await open(page, "/documents?q=存在しない語", "light");
  await expect(page.getByText("条件に一致するドキュメントがありません。")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "ページ送り" })).toHaveCount(0);
  await shot(page, "list-no-match-light", info.project.name);
});

for (const theme of themes) {
  test(`フォームの送信のエラー（${theme}）`, async ({ page }, info) => {
    await open(page, "/documents/new", theme);
    await page.getByRole("button", { name: "作成する" }).click();
    // 2つ以上のエラーは、件数と各入力欄へのリンクをまとめて出し、最初のエラーの入力欄へフォーカスを移す
    await expect(page.getByText("2件の入力を直してください。")).toBeVisible();
    await expect(page.getByLabel("タイトル")).toBeFocused();
    await shot(page, `form-error-${theme}`, info.project.name);
    // 直したら、入力欄から離れるのを待たずに、エラーとまとめの項目を消す
    await page.getByLabel("タイトル").fill("新しい議事録");
    await expect(page.getByText("タイトルを入力してください。")).toHaveCount(0);
    await expect(page.getByText("1件の入力を直してください。")).toBeVisible();
    // まとめのリンクで、入力欄へ移る
    await page.getByRole("link", { name: "本文：本文を入力してください。" }).click();
    await expect(page.getByLabel("本文")).toBeFocused();
    await page.getByLabel("本文").fill("決まったこと：なし。");
    await expect(page.getByRole("alert")).toHaveCount(0);
  });
}

test("フォーム：入力欄から離れたときに確かめ、保存したら詳細を開く", async ({ page }, info) => {
  await open(page, "/documents/42/edit", "light");
  const title = page.getByLabel("タイトル");
  await title.fill("");
  // 入力中は、まだエラーの出ていない入力欄を確かめない
  await expect(page.getByText("タイトルを入力してください。")).toHaveCount(0);
  await page.getByLabel("本文").focus();
  await expect(page.getByText("タイトルを入力してください。")).toBeVisible();
  // 1つだけのエラーでは、まとめを出さない
  await expect(page.getByText(/件の入力を直してください。/)).toHaveCount(0);
  await shot(page, "form-blur-error-light", info.project.name);
  await title.fill("週次の定例の議事録（11月24日）");
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByRole("button", { name: "保存中" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "週次の定例の議事録（11月24日）" })).toBeVisible();
  await expect(page.getByText("週次の定例の議事録（11月24日）を保存しました。")).toBeVisible();
});

test("フォーム：保存の失敗", async ({ page }, info) => {
  await open(page, "/documents/42/edit", "light");
  await page.getByText("保存に失敗させる").click();
  await page.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("保存できませんでした。時間をおいてもう一度保存してください。")).toBeVisible();
  // 失敗しても、入力した内容を消さない
  await expect(page.getByLabel("タイトル")).toHaveValue("週次の定例の議事録");
  await shot(page, "form-failed-light", info.project.name);
});

for (const theme of themes) {
  test(`ゴミ箱のまとめての操作（${theme}）`, async ({ page }, info) => {
    await open(page, "/trash", theme);
    const status = page.locator('p[role="status"]');
    await page.getByRole("checkbox", { name: "「使わなくなったリリースの手順」を選ぶ" }).check();
    await page.getByRole("checkbox", { name: "「障害の振り返り（書きかけ）」を選ぶ" }).check();
    await expect(status).toHaveText("2件を選択中");
    await shot(page, `trash-selected-${theme}`, info.project.name);
    await page.getByRole("button", { name: "完全に削除する" }).click();
    const dialog = page.getByRole("alertdialog", { name: "2件のドキュメントを完全に削除しますか？" });
    await expect(dialog).toBeVisible();
    // 開いた直後のフォーカスは、キャンセルに置く
    await expect(dialog.getByRole("button", { name: "キャンセル" })).toBeFocused();
    await shot(page, `trash-confirm-${theme}`, info.project.name);
    await dialog.getByRole("button", { name: "完全に削除する" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("2件のドキュメントを完全に削除しました。")).toBeVisible();
    await expect(page.getByText("使わなくなったリリースの手順")).toHaveCount(0);
    await expect(status).toHaveText("");
  });

  test(`ゴミ箱を空にする（${theme}）`, async ({ page }, info) => {
    await open(page, "/trash", theme);
    // 選んでいなくても、全件への操作で、ゴミ箱のすべてを片付けられる
    await page.getByRole("button", { name: "ゴミ箱を空にする" }).click();
    const dialog = page.getByRole("alertdialog", { name: "ゴミ箱の6件のドキュメントをすべて完全に削除しますか？" });
    await expect(dialog).toBeVisible();
    // 開いた直後のフォーカスは、キャンセルに置く
    await expect(dialog.getByRole("button", { name: "キャンセル" })).toBeFocused();
    await shot(page, `trash-empty-confirm-${theme}`, info.project.name);
    await dialog.getByRole("button", { name: "ゴミ箱を空にする" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("6件のドキュメントを完全に削除しました。")).toBeVisible();
    await expect(page.getByText("ゴミ箱は空です。")).toBeVisible();
    // 空になったら、することがないので、ゴミ箱を空にするボタンは置かない
    await expect(page.getByRole("button", { name: "ゴミ箱を空にする" })).toHaveCount(0);
    await shot(page, `trash-emptied-${theme}`, info.project.name);
  });
}

test("メニューを開いた状態（768px未満）", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "メニューのボタンは768px未満だけに出る");
  await open(page, "/documents", "light");
  await page.getByRole("button", { name: "メニューを開く" }).click();
  // メニューは、左から出すドロワーで開く
  const drawer = page.getByRole("dialog", { name: "メニュー" });
  await expect(drawer).toBeVisible();
  await shot(page, "menu-open-light", info.project.name, { fullPage: false });
  // 項目を選んだら閉じて、選んだ画面に移る
  await drawer.getByRole("link", { name: "ゴミ箱" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "ゴミ箱" })).toBeVisible();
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
