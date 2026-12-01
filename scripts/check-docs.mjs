// docs/ のドキュメントを検査する。
// - 禁止事項（`## 禁止事項` の下の `###`）の見出しのすぐ下に、決まりの名前と検査の1行がある（docs/rules.md の「書き方」）
// - 決まりの名前の接頭辞が、ファイルの場所に合う（docs/layout.md と docs/layout/ の中は LAYOUT）
// - 同じ決まりの名前が、2か所にない（並行するPRが同じ番号を付けたときに落とす）
// - docs/ のサブフォルダを含む、ドキュメントの相対リンクの先のファイルと見出しがある
// 依存パッケージを使わず、Node.js に入っているモジュールだけで読む。

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = join(root, "docs");
const errors = [];

// リンクを調べるファイル：docs/ の中のすべての .md と、ルートの README.md、AGENTS.md
function listMarkdown(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdown(path);
    return entry.name.endsWith(".md") ? [path] : [];
  });
}
const docs = listMarkdown(docsDir).sort();
const files = [...docs, join(root, "README.md"), join(root, "AGENTS.md")].filter(f => existsSync(f));

const rel = path => relative(root, path);

// コードブロックの外の行だけを返す（行番号つき）
function proseLines(text) {
  const lines = [];
  let fence = false;
  text.split("\n").forEach((line, i) => {
    if (line.startsWith("```")) {
      fence = !fence;
      return;
    }
    if (!fence) lines.push({ line, no: i + 1 });
  });
  return lines;
}

// GitHub と同じ形で、見出しからアンカーを作る
function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

const anchorsCache = new Map();
function anchorsOf(path) {
  if (!anchorsCache.has(path)) {
    const seen = new Map();
    const anchors = new Set();
    for (const { line } of proseLines(readFileSync(path, "utf8"))) {
      const m = line.match(/^#{1,6} (.*)$/);
      if (!m) continue;
      const base = slug(m[1]);
      const n = seen.get(base) ?? 0;
      anchors.add(n === 0 ? base : `${base}-${n}`);
      seen.set(base, n + 1);
    }
    anchorsCache.set(path, anchors);
  }
  return anchorsCache.get(path);
}

/* 1. 禁止事項の名前の行 */
const ruleLine = /^決まり：`([A-Z0-9]+)-([0-9]{3})`、検査：(`(check|lint):[a-z0-9-]+`|`review`|なし|なし（lint の予定）)$/;
const defined = new Map(); // 決まりの名前 -> 場所
for (const path of docs) {
  const lines = proseLines(readFileSync(path, "utf8"));
  const sub = relative(docsDir, path).split("/");
  // docs/layout/x.md なら layout、docs/color.md なら color
  const prefix = (sub.length > 1 ? sub[0] : basename(path, ".md")).toUpperCase();
  let inRules = false;
  lines.forEach(({ line, no }, i) => {
    if (/^#{1,2} /.test(line)) inRules = line === "## 禁止事項";
    if (inRules && line.startsWith("### ")) {
      // 見出しのすぐ下は、空行を1つ挟んだ名前の行
      const next = lines[i + 1]?.line;
      const named = lines[i + 2]?.line ?? "";
      if (next !== "" || !named.startsWith("決まり：")) {
        errors.push(`${rel(path)}:${no} 禁止事項「${line.slice(4)}」の下に、決まりの名前と検査の1行がない`);
      }
    }
    if (!line.startsWith("決まり：")) return;
    const m = line.match(ruleLine);
    if (!m) {
      errors.push(`${rel(path)}:${no} 決まりの名前と検査の1行の形が違う（${line}）`);
      return;
    }
    const name = `${m[1]}-${m[2]}`;
    if (m[1] !== prefix) errors.push(`${rel(path)}:${no} ${name} の接頭辞が、ファイルの場所に合わない（${prefix} にする）`);
    if (defined.has(name)) errors.push(`${rel(path)}:${no} ${name} が ${defined.get(name)} と重なる。番号を、今までに使ったいちばん大きい番号の次に付け直す`);
    else defined.set(name, `${rel(path)}:${no}`);
  });
}

/* 2. 相対リンク */
for (const path of files) {
  for (const { line, no } of proseLines(readFileSync(path, "utf8"))) {
    // インラインのコードの中のリンクの形は、リンクとして扱わない
    const text = line.replace(/`[^`]*`/g, "");
    for (const [, href] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^[a-z]+:/i.test(href)) continue;
      const [file, anchor] = href.split("#");
      const target = file === "" ? path : join(dirname(path), decodeURI(file));
      if (!existsSync(target)) {
        errors.push(`${rel(path)}:${no} リンク ${href} の先のファイルがない`);
        continue;
      }
      if (anchor !== undefined && statSync(target).isFile() && target.endsWith(".md")) {
        if (!anchorsOf(target).has(decodeURIComponent(anchor))) {
          errors.push(`${rel(path)}:${no} リンク ${href} の先の見出しがない`);
        }
      }
    }
  }
}

if (errors.length) {
  console.error(`ドキュメントの検査：${errors.length}件の問題`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

// 新しい決まりの番号を決めやすいように、接頭辞ごとのいちばん大きい番号を出す
const max = new Map();
for (const name of defined.keys()) {
  const [prefix, num] = name.split("-");
  max.set(prefix, Math.max(max.get(prefix) ?? 0, Number(num)));
}
const summary = [...max].map(([p, n]) => `${p}-${String(n).padStart(3, "0")}`).join("、");
console.log(`ドキュメントの検査：問題なし（${docs.length}ファイル、決まり${defined.size}個。いちばん大きい番号：${summary}）`);
