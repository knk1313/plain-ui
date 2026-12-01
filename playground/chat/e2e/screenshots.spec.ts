import { expect, test, type Page, type TestInfo } from "@playwright/test";

// チャットアプリの見本のページの画面を、ライトとダークで撮る。撮った画像は screenshots/chat/<幅>/<画面>-<モード>.png に置く。
// 送信中と生成中を決まった所で撮れるように、ページの時計を止めて、進める時間を決める（返答はダミーで、タイマーで少しずつ足す）

const themes = ["light", "dark"] as const;

async function open(page: Page, id: string, theme: (typeof themes)[number]) {
  await page.clock.install();
  await page.goto(`/?theme=${theme}#/c/${id}`);
  // 書体を読み込んでから撮る。読み込む前に撮ると、別の書体で描かれる
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("main")).toBeVisible();
}

async function shot(page: Page, name: string, info: TestInfo) {
  const width = info.project.name.replace(/^chat-/, "");
  // ドロワーの出る動き（200ms）の途中で撮らないように、動きを終えた状態で撮る
  await page.screenshot({ path: `screenshots/chat/${width}/${name}.png`, fullPage: true, animations: "disabled" });
}

const message = (page: Page) => page.getByRole("textbox", { name: "メッセージ" });

// 入力した文を送る。タッチの画面（hasTouch の project）では Enter で改行するので、送信のボタンを押す。ほかでは Enter で送る
async function send(page: Page, info: TestInfo) {
  if (info.project.use.hasTouch) await page.getByRole("button", { name: "送信する" }).click();
  else await message(page).press("Enter");
}

for (const theme of themes) {
  test(`長いメッセージとコード（${theme}）`, async ({ page }, info) => {
    await open(page, "3", theme);
    await expect(page.getByRole("heading", { level: 1, name: "議事録の書き方" })).toBeVisible();
    await expect(page.getByRole("button", { name: "コード（ts）をコピーする" })).toBeVisible();
    await shot(page, `conversation-${theme}`, info);
  });

  test(`空の会話（${theme}）`, async ({ page }, info) => {
    await open(page, "1", theme);
    await expect(page.getByText("まだメッセージがありません。")).toBeVisible();
    await shot(page, `empty-${theme}`, info);
  });

  test(`生成の停止と送信の失敗（${theme}）`, async ({ page }, info) => {
    await open(page, "2", theme);
    await expect(page.getByText("生成を止めました")).toBeVisible();
    await expect(page.getByRole("button", { name: "再送する" })).toBeVisible();
    await shot(page, `failed-${theme}`, info);
  });

  test(`送信中と生成中（${theme}）`, async ({ page }, info) => {
    await open(page, "1", theme);
    // 時計を止めて、進める時間だけで、撮る瞬間を決める（止めないと、撮っている間に返答が進む）
    await page.clock.pauseAt(Date.now() + 1000);
    await message(page).fill("週次の定例の議事録を、読みやすくするこつを教えてください。");
    await send(page, info);
    await expect(page.getByText("送信中")).toBeVisible();
    await expect(page.getByRole("button", { name: "生成を止める" })).toBeVisible();
    await shot(page, `sending-${theme}`, info);

    // 送信中が終わって返答が始まり、文がまだ出ていない間は、メッセージの並びの末尾に「返答を生成しています」を出す。入力欄のそばには出さない
    await page.clock.runFor(600);
    const loader = page.getByRole("status").filter({ hasText: "返答を生成しています" });
    await expect(loader).toBeVisible();
    await expect(page.locator("form").getByText("返答を生成しています")).toBeHidden();
    // メッセージの並びより後ろ、入力欄より前（DOM の順）にある
    const order = await page.evaluate(() => {
      const list = document.querySelector("ol[aria-label=メッセージ]")!;
      const status = [...document.querySelectorAll("[role=status]")].find(el => el.textContent?.includes("返答を生成しています"))!;
      const form = document.querySelector("form")!;
      return [list.compareDocumentPosition(status), status.compareDocumentPosition(form)];
    });
    expect(order[0] & 4).toBeTruthy();
    expect(order[1] & 4).toBeTruthy();
    await shot(page, `waiting-${theme}`, info);

    // 送信中の後、返答を少しずつ足す。途中の文は、読み上げの領域に入れない
    await page.clock.runFor(40 * 30);
    await expect(page.getByText("送信中")).toBeHidden();
    // 返答の文が出始めたら、生成中の表示は消す
    await expect(loader).toBeHidden();
    await expect(page.locator("main [aria-live=polite].sr-only")).toHaveText("");
    await shot(page, `generating-${theme}`, info);

    // 生成が終わったら、全文を一度だけ読み上げの領域に入れる
    await page.clock.runFor(40 * 300);
    await expect(page.getByRole("button", { name: "送信する" })).toBeVisible();
    await expect(page.locator("main [aria-live=polite].sr-only")).toContainText("この見本の返答はダミーです。");
  });
}

test("生成を止める", async ({ page }, info) => {
  await open(page, "1", "light");
  // 時計を止めて、進める時間だけで返答の進み具合を決める（止めないと、撮るまでの実時間ぶん返答が進み、撮るたびに画像が変わる）
  await page.clock.pauseAt(Date.now() + 1000);
  await message(page).fill("リリースの手順を教えてください。");
  await send(page, info);
  await page.clock.runFor(600 + 40 * 20);
  await page.getByRole("button", { name: "生成を止める" }).click();
  await expect(page.getByText("生成を止めました", { exact: true })).toBeVisible();
  // 止めたら、同じボタンが送信のボタンに戻る。それまでに出た返答は残す
  await expect(page.getByRole("button", { name: "送信する" })).toBeVisible();
  await expect(page.getByText("「リリースの手順を教えてください。」について答えます。", { exact: true })).toBeVisible();
  await shot(page, "stopped-light", info);
});

test("送れなかったメッセージを再送する", async ({ page }) => {
  await open(page, "2", "light");
  await page.getByRole("button", { name: "再送する" }).click();
  await expect(page.getByText("送信中")).toBeVisible();
  await page.clock.runFor(600 + 40 * 300);
  await expect(page.getByRole("button", { name: "再送する" })).toBeHidden();
  await expect(page.getByText("送信できませんでした。", { exact: false })).toBeHidden();
});

test("上へスクロールしたら追いかけない", async ({ page }, info) => {
  await open(page, "3", "light");
  // 時計を止めて、進める時間だけで返答の進み具合を決める
  await page.clock.pauseAt(Date.now() + 1000);
  await message(page).fill("もう少し詳しく教えてください。");
  await send(page, info);
  await page.clock.runFor(600 + 40 * 10);
  // 生成中に上へスクロールすると、追いかけるのをやめ、「最新のメッセージへ」を出す
  const scroller = page.locator("main .overflow-y-auto").first();
  await scroller.evaluate(el => el.scrollTo({ top: 0 }));
  const latest = page.getByRole("button", { name: "最新のメッセージへ" });
  await expect(latest).toBeVisible();
  await page.clock.runFor(40 * 30);
  expect(await scroller.evaluate(el => el.scrollTop)).toBe(0);
  await shot(page, "scrolled-up-light", info);
  // 押すと一番下へ移り、入力欄へフォーカスを移す
  await latest.click();
  await expect(latest).toBeHidden();
  await expect(message(page)).toBeFocused();
});

test("添付ファイル", async ({ page }, info) => {
  await open(page, "1", "light");
  // ファイルを選んだことにする。2つ目は上限の10MBを超える大きさにする（型の検査が Node の型を読まないので、ページの中で作る）
  await page.locator("input[type=file]").evaluate((input: HTMLInputElement) => {
    const files = new DataTransfer();
    files.items.add(new File(["見本"], "議事録.pdf", { type: "application/pdf" }));
    files.items.add(new File([new Uint8Array(11 * 1024 * 1024)], "会議の録画.mp4", { type: "video/mp4" }));
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.getByText("10MBより大きいファイルは添付できません。", { exact: false })).toBeVisible();
  await page.clock.runFor(300);
  await message(page).fill("この議事録を要約してください。");
  const sendButton = page.getByRole("button", { name: "送信する" });
  const before = await sendButton.boundingBox();
  // 送れない添付があるときは送らず、文も消さない
  await send(page, info);
  await expect(page.getByText("アップロードが終わってから送信してください。")).toBeVisible();
  // 知らせが出ても、入力欄と送信のボタンは動かない（COMPONENTS-084）
  expect(await sendButton.boundingBox()).toEqual(before);
  await expect(message(page)).toHaveValue("この議事録を要約してください。");
  await shot(page, "attachments-light", info);
  // 送らなかった後も、添付を直せば同じ文のまま送れる（二重に送らない仕組みで、送れないまま止めない）
  await page.getByRole("button", { name: "「会議の録画.mp4」の添付を外す" }).click();
  await page.clock.runFor(300 * 4);
  await send(page, info);
  await expect(page.getByRole("list", { name: "メッセージ" }).getByText("この議事録を要約してください。", { exact: true })).toBeVisible();
});

test("タッチの画面では、Enter で改行し、送信のボタンで送る", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "タッチの画面だけの振る舞い");
  await open(page, "1", "light");
  await expect(message(page)).toHaveAttribute("enterkeyhint", "enter");
  await message(page).fill("1行目");
  await message(page).press("Enter");
  await message(page).pressSequentially("2行目");
  await expect(message(page)).toHaveValue("1行目\n2行目");
  await expect(page.getByText("まだメッセージがありません。")).toBeVisible();
  await page.getByRole("button", { name: "送信する" }).click();
  await expect(page.getByText("まだメッセージがありません。")).toBeHidden();
});

test("コマンドの一覧", async ({ page }, info) => {
  await open(page, "1", "light");
  // 「/」でコマンドの一覧を開き、Enter で選ぶ
  await message(page).pressSequentially("/");
  await expect(page.getByRole("listbox", { name: "コマンド" })).toBeVisible();
  await shot(page, "commands-light", info);
  await message(page).press("Enter");
  await expect(message(page)).toHaveValue("/summarize ");
});

test("会話の一覧のドロワー（768px未満）", async ({ page }, info) => {
  test.skip(info.project.name !== "chat-mobile", "会話の一覧を開くボタンは768px未満だけに出る");
  await open(page, "3", "light");
  await page.getByRole("button", { name: "会話の一覧を開く" }).click();
  const drawer = page.getByRole("dialog", { name: "会話の一覧" });
  await expect(drawer).toBeVisible();
  await shot(page, "drawer-light", info);
  // 会話を選んだら閉じる
  await drawer.getByRole("link", { name: "新しい会話" }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "新しい会話" })).toBeVisible();
});
