// PRを出す前の検査を、まとめて順に走らせる。
// 1つが落ちても残りを走らせ、最後に、どれが通り、どれが落ちたかを並べる。1つでも落ちたら終了コード1で終える。
//
// 使い方：
//   node scripts/check.mjs          速い検査（pnpm check）。ブラウザを使わず、1〜2分で終わるもの
//   node scripts/check.mjs render   Storybook を描く重い検査（pnpm check:render）。Playwright の Chromium が要る
//
// 見た目の差分（pnpm check:visual）は、基準のブランチと比べ、違いがあっても失敗とは限らないので、ここには入れない

import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// 検査の組。名前は package.json の scripts の名前
const groups = {
  // トークン、ドキュメント、リントは数秒で終わるので先に走らせ、決まりからの外れを早く出す
  fast: ["check:tokens", "check:docs", "lint", "check:types", "test", "check:package"],
  // Storybook を1回だけビルドし、アイコンと文字の揃えと、a11y の検査を続けて走らせる
  render: ["check:render:run"],
};

const group = process.argv[2] ?? "fast";
const steps = groups[group];
if (!steps) {
  console.error(`検査の組「${group}」はない。${Object.keys(groups).join("、")} から選ぶ`);
  process.exit(2);
}

const results = [];
for (const name of steps) {
  console.log(`\n▶ pnpm ${name}`);
  const started = Date.now();
  const run = spawnSync("pnpm", ["run", "--silent", name], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
  results.push({ name, ok: run.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
}

console.log("\n検査の結果：");
for (const { name, ok, seconds } of results) console.log(`  ${ok ? "✓" : "✗"} ${name}（${seconds}秒）`);
const failed = results.filter(r => !r.ok);
if (failed.length > 0) {
  console.log(`\n${failed.length}件が落ちた：${failed.map(r => r.name).join("、")}`);
  process.exit(1);
}
console.log("\nすべて通った");
