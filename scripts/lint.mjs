// 部品と見本のページのコードを、docs/ の決まりで検査する（#26）。
//   node scripts/lint.mjs            すべての分野
//   node scripts/lint.mjs colors     分野を選ぶ（pnpm lint:colors）
// 分野ごとのルールは scripts/lint/<分野>.mjs に置き、export const rules = [{ id, check }] で書き出す。
// check() は、決まりから外れた所を [{ file, line, detail }] で返す。
//
// エラーには、決まりの名前、題、ドキュメントの場所を出す（#26 で決めた形）。名前と題と場所は docs/ から引く。
// docs/ の決まりの検査の行（決まり：`COLOR-001`、検査：`lint:colors`）と、登録したルールが食い違うときも落とす。
// 決まりの例外は、その行かすぐ上の行に、理由を付けて書く：
//   // lint-ignore COLOR-001 理由
//   {/* lint-ignore COLOR-001 理由 */}
// ファイル全体の例外は、先頭の20行のどこかに書く：// lint-ignore-file COLOR-001 理由
// 理由のない lint-ignore と、何も止めていない lint-ignore も落とす。
// 依存パッケージを使わず、Node.js に入っているモジュールだけで読む（RULES-004）。
//
// 使う側のプロジェクトでは、scripts/plain-ui-lint.mjs（npx plain-ui-lint）から、調べるフォルダを決めて走らせる。
// 決まりと tokens.css はパッケージの中から読み、コードと package.json は使う側から読む。
// plain-ui の中の作り方だけの決まり（internal: true のルール）は、使う側では走らせない。

import { readFileSync, readdirSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { consumer, packageRoot, read, rel, root, sets } from "./lint/shared.mjs";

const docsDir = join(packageRoot, "docs");
const lintDir = join(packageRoot, "scripts", "lint");
const errors = [];

/* 1. docs/ の決まり：名前 -> 題、場所、検査 */
function listMarkdown(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = join(dir, e.name);
    return e.isDirectory() ? listMarkdown(p) : e.name.endsWith(".md") ? [p] : [];
  });
}
const docRules = new Map();
for (const path of listMarkdown(docsDir)) {
  // 決まりの書き方を説明する rules.md の例は、本物の決まりではない
  if (relative(docsDir, path) === "rules.md") continue;
  const lines = readFileSync(path, "utf8").split("\n");
  let fence = false;
  lines.forEach((line, i) => {
    if (line.startsWith("```")) fence = !fence;
    if (fence) return;
    const m = line.match(/^決まり：`([A-Z0-9]+-\d{3})`、検査：(.*)$/);
    if (m) docRules.set(m[1], { title: lines[i - 2].replace(/^### /, ""), file: relative(root, path), check: m[2] });
  });
}
// rules.md の中の本物の決まり（RULES-NNN）だけは読む
{
  const lines = readFileSync(join(docsDir, "rules.md"), "utf8").split("\n");
  let fence = false;
  lines.forEach((line, i) => {
    if (line.startsWith("```")) fence = !fence;
    if (fence) return;
    const m = line.match(/^決まり：`(RULES-\d{3})`、検査：(.*)$/);
    if (m) docRules.set(m[1], { title: lines[i - 2].replace(/^### /, ""), file: relative(root, join(docsDir, "rules.md")), check: m[2] });
  });
}

/* 2. 分野とルール */
const allAreas = readdirSync(lintDir)
  .filter(f => f.endsWith(".mjs") && !["shared.mjs", "css-focus.mjs"].includes(f)) // 分野ではない、共通の道具を除く
  .map(f => basename(f, ".mjs"))
  .sort();
const asked = process.argv.slice(2);
for (const a of asked) if (!allAreas.includes(a)) errors.push(`分野「${a}」がない（${allAreas.join("、")}）`);
const areas = asked.length ? asked.filter(a => allAreas.includes(a)) : allAreas;

const registered = new Map(); // 決まりの名前 -> 分野
const runs = [];
for (const area of areas) {
  // ファイルのパスのままでは、Windows で読めない。file: の URL にして読む
  const { rules } = await import(pathToFileURL(join(lintDir, `${area}.mjs`)).href);
  for (const rule of rules) {
    const doc = docRules.get(rule.id);
    if (!doc) errors.push(`${rule.id}：docs/ に、この名前の決まりがない（scripts/lint/${area}.mjs）`);
    else if (doc.check !== `\`lint:${area}\``) errors.push(`${rule.id}：docs の検査の行が ${doc.check} で、\`lint:${area}\` ではない（${doc.file}）`);
    registered.set(rule.id, area);
    if (consumer && rule.internal) continue;
    runs.push({ area, rule });
  }
}
// docs で lint:<分野> と書いた決まりが、その分野にあるか
for (const [id, doc] of docRules) {
  const m = doc.check.match(/^`lint:([a-z0-9-]+)`$/);
  if (!m || !areas.includes(m[1])) continue;
  if (registered.get(id) !== m[1]) errors.push(`${id}：docs は \`lint:${m[1]}\` で検査すると書くが、scripts/lint/${m[1]}.mjs にない（${doc.file}）`);
}

/* 3. lint-ignore */
const ignoreRe = /lint-ignore(-file)? ((?:[A-Z0-9]+-\d{3})(?:[、, ]+[A-Z0-9]+-\d{3})*)(.*)$/;
const ignores = new Map(); // path -> [{ ids, line, file, used }]
function ignoresOf(path) {
  if (!ignores.has(path)) {
    const list = [];
    read(path)
      .split("\n")
      .forEach((text, i) => {
        const m = text.match(ignoreRe);
        if (!m) return;
        const reason = m[3].replace(/\*\/\s*\}?\s*$/, "").trim();
        // 行の先頭からコメントだけの行（// … か {/* … */}）なら、次の行も止める。コードの後ろに書いたものは、その行だけを止める
        const alone = /^\s*(?:\/\/|\{\s*\/\*|\/\*)/.test(text);
        const entry = { ids: m[2].split(/[、, ]+/), line: i + 1, file: Boolean(m[1]), alone, reason, used: new Set() };
        if (entry.file && i >= 20) errors.push(`${rel(path)}:${i + 1} lint-ignore-file は、先頭の20行に書く`);
        if (!reason) errors.push(`${rel(path)}:${i + 1} lint-ignore に理由がない（${entry.ids.join("、")}）`);
        list.push(entry);
      });
    ignores.set(path, list);
  }
  return ignores.get(path);
}
function ignored(path, line, id) {
  for (const entry of ignoresOf(path)) {
    if (!entry.ids.includes(id)) continue;
    if (entry.file || entry.line === line || (entry.alone && entry.line === line - 1)) {
      entry.used.add(id);
      return true;
    }
  }
  return false;
}

/* 4. 実行 */
const found = new Map(); // 決まりの名前 -> [行]
for (const { rule } of runs) {
  for (const issue of rule.check()) {
    if (issue.file && issue.line && ignored(issue.file, issue.line, rule.id)) continue;
    if (!found.has(rule.id)) found.set(rule.id, []);
    found.get(rule.id).push(`${issue.file ? rel(issue.file) : ""}${issue.line ? `:${issue.line}` : ""} ${issue.detail}`.trim());
  }
}
// lint-ignore の点検。見つかったもののないファイルの lint-ignore も読む（理由のないもの、何も止めていないものを残さない）
for (const path of new Set([...sets.code, ...sets.css])) ignoresOf(path);
const fullRun = areas.length === allAreas.length;
for (const [path, list] of ignores) {
  for (const entry of list) {
    for (const id of entry.ids) {
      const where = `${rel(path)}:${entry.line}`;
      if (!docRules.has(id)) errors.push(`${where} lint-ignore ${id} という決まりが、docs/ にない`);
      // すべての分野を走らせたときは、どの分野にもない決まりの lint-ignore も落とす（何も止めない）
      else if (fullRun && !registered.has(id)) errors.push(`${where} lint-ignore ${id} は、リントで検査していない決まり。消す`);
      // 何も止めていない lint-ignore（今回走らせた決まりの分だけ）
      else if (registered.has(id) && !entry.used.has(id)) errors.push(`${where} lint-ignore ${id} が、何も止めていない。消す`);
    }
  }
}

// 使う側で、調べるファイルが1つもないときは、フォルダの指定の誤りとして落とす（何も調べずに「問題なし」と出さない）
if (consumer && sets.code.length + sets.css.length + (sets.html?.length ?? 0) === 0) errors.push("調べるファイル（.tsx、.ts、.jsx、.js、.css、.html）が、指定したフォルダの中にない");

const total = [...found.values()].reduce((n, l) => n + l.length, 0) + errors.length;
const label = consumer ? "Plain UI のリント" : asked.length ? `リント（${areas.join("、")}）` : "リント";
if (total === 0) {
  console.log(`${label}：問題なし（決まり${runs.length}個、分野${areas.length}つ${consumer ? `、ファイル${new Set([...sets.code, ...sets.css, ...sets.html]).size}個` : ""}）`);
  process.exit(0);
}
console.error(`${label}：${total}件の問題`);
for (const e of errors) console.error(`- ${e}`);
for (const [id, lines] of [...found].sort(([a], [b]) => a.localeCompare(b))) {
  const doc = docRules.get(id);
  console.error(`${id} ${doc?.title ?? ""}（${doc?.file ?? "docs にない"}）`);
  for (const l of lines) console.error(`  - ${l}`);
}
process.exit(1);
