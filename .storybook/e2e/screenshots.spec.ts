import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Storybook のストーリーを1つずつ、ライトとダークで撮る。撮った画像は screenshots/components/<ストーリーのid>-<モード>.png に置く
// 一部だけ撮るときは、pnpm screenshot:components --grep "Tabs" のように、ストーリーの title で絞る。
// 見本のページのストーリー（title が「見本のページ/」で始まるもの）は、1280px と 390px の幅で、ページ全体を撮る

interface StoryEntry {
  id: string;
  title: string;
  name: string;
  type: "story" | "docs";
}

// ビルドした Storybook の目次から、ストーリーだけを取り出す
const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8")) as { entries: Record<string, StoryEntry> };
const stories = Object.values(index.entries).filter(entry => entry.type === "story");

for (const story of stories) {
  for (const mode of ["light", "dark"] as const) {
    test(`${story.title} / ${story.name} / ${mode}`, async ({ page }) => {
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=theme:${mode}`);
      const root = page.locator("#storybook-root");
      // ストーリーが描かれ、モードが切り替わるのを待つ
      await expect(root.locator(":scope > *")).not.toHaveCount(0);
      await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
      // 動きを止め、書体の読み込みを待ってから撮る
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.evaluate(() => document.fonts.ready);
      // ストーリーの描画と play（開く操作など）が終わるのを待つ。通信が止まるのを待つより速い
      await page.waitForFunction(() => {
        const phase = (window as { __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } } }).__STORYBOOK_PREVIEW__?.currentRender?.phase;
        return phase === "finished" || phase === "errored" || phase === "aborted";
      });
      // 出るときの動き（不透明度の変化など）が終わるのを待つ
      await page.waitForTimeout(300);
      // 見本のページは画面全体なので、切り出さずにページ全体を撮る。見本のページの決まりと同じく、1280px と 390px の幅で撮る。
      // 390px の画像は screenshots/components/<ストーリーのid>-390-<モード>.png に置く
      if (story.title.startsWith("見本のページ/")) {
        for (const width of [1280, 390]) {
          await page.setViewportSize({ width, height: 800 });
          // 幅を変えた後の配置が決まるのを、2フレーム待つ
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const suffix = width === 1280 ? mode : `390-${mode}`;
          await page.screenshot({ path: `screenshots/components/${story.id}-${suffix}.png`, fullPage: true, animations: "disabled" });
        }
        return;
      }
      // ダイアログやメニューが開いているときは、最前面の層に出て部品の範囲の外に描かれるので、画面全体を撮る
      const topLayerOpen = await page.evaluate(() => Boolean(document.querySelector("dialog[open], :popover-open")));
      if (topLayerOpen) {
        await page.screenshot({ path: `screenshots/components/${story.id}-${mode}.png`, animations: "disabled" });
        return;
      }
      // 部品のある範囲だけを、周りに16pxの余白を付けて切り出す（右の空いた所を撮らない）
      const box = await root.evaluate(element => {
        // 地の色も枠線もない、全幅に広がる入れ物（並べるための div など）は除き、中身の大きさで範囲を決める。
        // バナーや表のように、見た目を持つ全幅の要素は残す
        const full = element.getBoundingClientRect().width;
        const isBareWide = (child: Element, rect: DOMRect) => {
          if (rect.width < full - 32) return false;
          const style = getComputedStyle(child);
          const noFill = style.backgroundColor === "rgba(0, 0, 0, 0)" || style.backgroundColor === "transparent";
          const noBorder = ["Top", "Right", "Bottom", "Left"].every(side => style.getPropertyValue(`border-${side.toLowerCase()}-width`) === "0px");
          return noFill && noBorder;
        };
        const rects = [...element.querySelectorAll(":scope > * *")]
          .map(child => [child, child.getBoundingClientRect()] as const)
          .filter(([child, rect]) => rect.width > 0 && rect.height > 0 && !isBareWide(child, rect))
          .map(([, rect]) => rect);
        // 文字の範囲も足す。全幅の入れ物の中に、要素で包まない文字だけがあるとき（Label、タブのパネルなど）に、文字が切れないようにする
        {
          const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            rects.push(range.getBoundingClientRect());
          }
        }
        const left = Math.min(...rects.map(rect => rect.left));
        const top = Math.min(...rects.map(rect => rect.top));
        const right = Math.max(...rects.map(rect => rect.right));
        const bottom = Math.max(...rects.map(rect => rect.bottom));
        return { x: Math.max(0, left - 16), y: Math.max(0, top - 16), width: right - left + 32, height: bottom - top + 32 };
      });
      await page.screenshot({ path: `screenshots/components/${story.id}-${mode}.png`, clip: box, fullPage: true, animations: "disabled" });
    });
  }
}
