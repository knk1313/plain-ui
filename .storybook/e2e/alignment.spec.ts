import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// 横に並べたアイコンと文字が、縦にずれていないかを、ストーリーを実際に描いて測る。pnpm check:alignment で実行する
// アイコンの中央と、隣の文字の1行目の中央を比べる（docs/layout/alignment.md の並びの揃え）。
// items-center で1行の文字と揃えるときも、items-start で複数行の文字の1行目に揃えるときも、同じ比べ方で見られる
// 書体が字を上寄りに描くずれ（text-trim で直すもの）は、要素の位置では測れないので見ない

interface StoryEntry {
  id: string;
  title: string;
  name: string;
  type: "story" | "docs";
}

interface Misalignment {
  width?: number;
  row: string;
  text: string;
  diff: number;
}

// これより大きいずれを落とす。小数のpxの丸めで出る差は許す
const tolerance = 0.5;

// 1行で並ぶ幅と、折り返す幅の両方で測る
const widths = [1280, 390];

// ビルドした Storybook の目次から、ストーリーだけを取り出す
const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as { entries: Record<string, StoryEntry> };
const stories = Object.values(index.entries).filter(entry => entry.type === "story");

// ページの中で、横に並べたアイコンと文字の組をすべて探し、縦の中央の差を返す（page.evaluate に渡すので、外の変数を使わない）
function measureInPage(): Misalignment[] {
  const isVisible = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.position !== "absolute" && style.position !== "fixed";
  };
  // 入力欄（textarea）の中の文章は、アイコンと揃える文字ではないので数えない（コンポーザーの入力欄の横に、アイコンのボタンを縦に並べるときなど）
  const hasText = (element: Element) => {
    if (element.matches("textarea")) return false;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.closest("textarea") && node.textContent?.trim()) return true;
    }
    return false;
  };
  const hasSize = (element: Element) => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  };
  // 測るもの：見えている svg（アイコン）。見えている svg がなければ、チェックボックスのような操作の部品を包んだ要素そのもの。
  // 中に隠れた svg（選んでいないときのチェックの印など）は大きさが0なので、測らない
  const iconOf = (element: Element) => {
    if (hasText(element)) return null;
    if (element instanceof SVGSVGElement) return hasSize(element) ? element : null;
    const svg = [...element.querySelectorAll("svg")].find(hasSize);
    if (svg) return svg;
    return element.querySelector("input, [role]") ? element : null;
  };
  // 文字の1行目の中央。
  // text-trim（text-box）で文字の箱を切り詰めた要素は、切り詰めた箱の中央を見る
  const firstLineCenter = (element: Element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      const start = text.search(/\S/);
      if (start < 0 || !node.parentElement || !isVisible(node.parentElement)) continue;
      for (let ancestor: Element | null = node.parentElement; ancestor && ancestor !== element.parentElement; ancestor = ancestor.parentElement) {
        const trim = getComputedStyle(ancestor).getPropertyValue("text-box-trim");
        if (trim && trim !== "none") {
          const rect = ancestor.getBoundingClientRect();
          return rect.top + rect.height / 2;
        }
      }
      // 文字の箱（Range）の位置は整数のpxに丸められるので、使わない。
      // 1行の高さで幅0の印を、行の上端に揃えて文字の前に置き、その中央を測ってから外す
      const probe = document.createElement("span");
      probe.style.cssText = "display:inline-block;width:0;height:1lh;vertical-align:top";
      node.parentNode!.insertBefore(probe, node);
      const rect = probe.getBoundingClientRect();
      probe.remove();
      return rect.top + rect.height / 2;
    }
    return null;
  };
  const describe = (element: Element) =>
    `<${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">`;

  const results: { row: string; text: string; diff: number }[] = [];
  for (const row of document.querySelectorAll("#storybook-root *, dialog[open] *, :popover-open *")) {
    const style = getComputedStyle(row);
    if (!style.display.includes("flex") || !style.flexDirection.startsWith("row")) continue;
    const children = [...row.children].filter(isVisible);
    const iconIndex = children.findIndex(child => iconOf(child));
    if (iconIndex < 0) continue;
    // アイコンのすぐ隣の、文字を持つ要素と比べる（後ろを先に探す）
    const textChild = [...children.slice(iconIndex + 1), ...children.slice(0, iconIndex).reverse()].find(hasText);
    if (!textChild) continue;
    const icon = iconOf(children[iconIndex])!;
    const iconRect = icon.getBoundingClientRect();
    const lineCenter = firstLineCenter(textChild);
    if (lineCenter === null) continue;
    const diff = iconRect.top + iconRect.height / 2 - lineCenter;
    results.push({ row: describe(row), text: (textChild.textContent ?? "").trim().slice(0, 30), diff: Math.round(diff * 1000) / 1000 });
  }
  return results;
}

for (const story of stories) {
  test(`${story.title} / ${story.name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: widths[0], height: 800 });
    await page.goto(`/iframe.html?id=${story.id}&viewMode=story`);
    // ストーリーの描画と play（開く操作など）が終わるのを待つ。通信が止まるのを待つより速い
    await page.waitForFunction(() => {
      const phase = (window as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }).__STORYBOOK_PREVIEW__?.currentRender?.phase;
      return phase === "finished" || phase === "errored" || phase === "aborted";
    });
    await expect(page.locator("#storybook-root > *")).not.toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);

    // 同じページの幅を変えながら測る。幅ごとに開き直さない
    const found: Misalignment[] = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      // 幅を変えた後の配置が決まるのを、2フレーム待つ
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      found.push(...(await page.evaluate(measureInPage)).map(result => ({ width, ...result })));
    }

    const misaligned = found.filter(result => Math.abs(result.diff) > tolerance);
    // 正の値はアイコンが下に、負の値は上にずれている
    expect(misaligned, "アイコンの中央が、隣の文字の1行目の中央からずれている").toEqual([]);
  });
}
