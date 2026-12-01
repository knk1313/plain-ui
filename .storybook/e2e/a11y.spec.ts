import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Storybook のストーリーを実際に描き、axe-core でアクセシビリティの違反を探す。pnpm check:a11y で実行する
// 目安は WCAG 2.2 AA（docs/a11y.md）。ライトとダークの両方、1280px と 390px の幅で調べる（色のコントラストを含む）
// 調べる幅は、screenshots.spec.ts と同じく、ストーリーの parameters の screenshot.widths で替えられる
// 許す違反は a11y-allowlist.json に、ストーリーのid・ルールのid・要素の数・理由で書く。
// 理由のない項目、どの違反にも当たらない項目（古くなったもの）、書いていない違反、要素の数が合わない項目は、どれも失敗にする

interface StoryEntry {
  id: string;
  title: string;
  name: string;
  type: "story" | "docs";
}

interface AllowEntry {
  story: string;
  rule: string;
  // 許す要素の数（モードと幅をまたいで、同じ要素は1つと数える）。違反の要素が増えたときに、黙って許さないため、件数も合わせる
  nodes: number;
  reason: string;
}

interface Found {
  rule: string;
  impact: string;
  help: string;
  helpUrl: string;
  target: string;
  html: string;
  summary: string;
  // 見つかったモードと幅（例：light 1280px）
  where: Set<string>;
}

const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as { entries: Record<string, StoryEntry> };
const stories = Object.values(index.entries).filter(entry => entry.type === "story");
const allowlist = JSON.parse(readFileSync(".storybook/e2e/a11y-allowlist.json", "utf8")) as AllowEntry[];

const MODES = ["light", "dark"] as const;
const DEFAULT_WIDTHS = [1280, 390];
const DEFAULT_WIDTH = 1280;
// 調べるルールの分類。WCAG 2.0 / 2.1 / 2.2 の A と AA。best-practice は入れない（ストーリー1つは画面ではないので、region、landmark-one-main、page-has-heading-one が全ストーリーで出てしまう）
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// ストーリーを開き、描画と play（開く操作など）が終わるまで待つ
async function openStory(page: Page, id: string, mode: "light" | "dark") {
  // 動きを減らす設定は、開く前に決める（開いた後だと、出るときの動きが、設定の前に動き出す）
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${mode}`);
  await expect(page.locator("#storybook-root > *")).not.toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => {
    const phase = (window as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }).__STORYBOOK_PREVIEW__?.currentRender?.phase;
    return phase === "finished" || phase === "errored" || phase === "aborted";
  });
  // 出るときの動き（不透明度の変化など）が終わるのを待つ。途中の色でコントラストを測らないため。
  // 動いているものがなくなるまで待ち、無限に続く動き（スピナーなど）は待たない
  await page.evaluate(async () => {
    const finite = () => document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity);
    await Promise.all(finite().map(a => a.finished.catch(() => undefined)));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

// parameters の screenshot.widths を読む（index.json には parameters が入らないので、描いたページから読む）
async function readWidths(page: Page): Promise<number[] | undefined> {
  const widths = await page.evaluate(() => {
    type Preview = { currentRender?: { story?: { parameters?: { screenshot?: { widths?: unknown } } } } };
    return (window as { __STORYBOOK_PREVIEW__?: Preview }).__STORYBOOK_PREVIEW__?.currentRender?.story?.parameters?.screenshot?.widths;
  });
  if (widths === undefined) return undefined;
  if (!Array.isArray(widths) || widths.length === 0 || !widths.every(width => Number.isInteger(width) && width > 0)) {
    throw new Error(`parameters の screenshot.widths は、正の整数の幅を1つ以上並べた配列にする（今の値：${JSON.stringify(widths)}）`);
  }
  return widths;
}

test("a11y-allowlist.json の項目は、理由があり、ストーリーのidが実在する", () => {
  const ids = new Set(stories.map(story => story.id));
  const problems: string[] = [];
  for (const entry of allowlist) {
    const label = `${entry.story} / ${entry.rule}`;
    if (!entry.story || !entry.rule) problems.push(`story と rule は必須：${JSON.stringify(entry)}`);
    else if (!ids.has(entry.story)) problems.push(`${label}：このidのストーリーがない`);
    if (typeof entry.reason !== "string" || entry.reason.trim() === "") problems.push(`${label}：reason（許す理由）が空`);
    if (!Number.isInteger(entry.nodes) || entry.nodes < 1) problems.push(`${label}：nodes（許す要素の数）は、1以上の整数にする`);
  }
  const keys = allowlist.map(entry => `${entry.story} / ${entry.rule}`);
  for (const key of keys) if (keys.indexOf(key) !== keys.lastIndexOf(key)) problems.push(`${key}：同じ項目が重なっている`);
  expect(problems, "a11y-allowlist.json の書き方が正しくない").toEqual([]);
});

for (const story of stories) {
  test(`${story.title} / ${story.name}`, async ({ page }) => {
    // 1つのストーリーを、モード2つ、幅ごとに開き直して調べるので、混んだ実行環境でも足りるようにする
    test.setTimeout(120_000);
    const found = new Map<string, Found>();
    for (const mode of MODES) {
      await page.setViewportSize({ width: DEFAULT_WIDTH, height: 800 });
      await openStory(page, story.id, mode);
      const widths = (await readWidths(page)) ?? DEFAULT_WIDTHS;
      // 今の画面の幅。最初は既定の幅で開いている
      let current = DEFAULT_WIDTH;
      for (const width of widths) {
        // 今と違う幅では、その幅で開き直す（幅で出るものが変わるストーリーの play を、その幅で動かすため）
        if (width !== current) {
          await page.setViewportSize({ width, height: 800 });
          await openStory(page, story.id, mode);
          current = width;
        }
        // axe は文書全体を調べるので、dialog[open] や :popover-open の中（最前面の層）も含まれる
        const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        for (const violation of result.violations) {
          for (const node of violation.nodes) {
            const target = node.target.join(" ");
            const key = `${violation.id}\n${target}`;
            const item = found.get(key) ?? {
              rule: violation.id,
              impact: violation.impact ?? "不明",
              help: violation.help,
              helpUrl: violation.helpUrl,
              target,
              html: node.html.slice(0, 200),
              summary: (node.failureSummary ?? "").replace(/\s+/g, " ").trim(),
              where: new Set<string>(),
            };
            item.where.add(`${mode} ${width}px`);
            found.set(key, item);
          }
        }
      }
    }

    const entries = allowlist.filter(entry => entry.story === story.id);
    const allowed = new Set(entries.map(entry => entry.rule));
    const foundRules = new Set([...found.values()].map(item => item.rule));
    const violations = [...found.values()].filter(item => !allowed.has(item.rule));
    const stale = [...allowed].filter(rule => !foundRules.has(rule));
    // 許した違反の要素が、許した数と違う（増えた、または減った）
    const countMismatch = entries
      .filter(entry => foundRules.has(entry.rule))
      .map(entry => ({ entry, actual: [...found.values()].filter(item => item.rule === entry.rule) }))
      .filter(({ entry, actual }) => actual.length !== entry.nodes);

    const messages: string[] = [];
    for (const item of violations) {
      messages.push(
        [
          `[${item.impact}] ${item.rule}：${item.help}`,
          `  ストーリー：${story.title} / ${story.name}（id：${story.id}）`,
          `  モードと幅：${[...item.where].join("、")}`,
          `  要素：${item.target}`,
          `  HTML：${item.html}`,
          `  内容：${item.summary}`,
          `  詳しく：${item.helpUrl}`,
        ].join("\n"),
      );
    }
    for (const { entry, actual } of countMismatch) {
      messages.push(
        [
          `許した要素の数が合わない：${story.id} / ${entry.rule} は、${entry.nodes} 件を許しているが、${actual.length} 件ある`,
          ...actual.map(item => `  要素：${item.target}（${[...item.where].join("、")}）`),
          "  増えた要素は直す。減ったときは、a11y-allowlist.json の nodes を直す",
        ].join("\n"),
      );
    }
    for (const rule of stale) {
      messages.push(`許す項目が古い：${story.id} / ${rule} は、この違反が出なくなった。a11y-allowlist.json から消す`);
    }
    expect(messages, "アクセシビリティの違反がある").toEqual([]);
  });
}
