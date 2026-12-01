// docs/ のドキュメントを検査する。
// - 禁止事項（`## 禁止事項` の下の `###`）の見出しのすぐ下に、決まりの名前と検査の1行がある（docs/rules.md の「書き方」）
// - 決まりの名前の接頭辞が、ファイルの場所に合う（docs/layout.md と docs/layout/ の中は LAYOUT）
// - 同じ決まりの名前が、2か所にない（並行するPRが同じ番号を付けたときに落とす）
// - docs/ のサブフォルダを含む、ドキュメントの相対リンクの先のファイルと見出しがある
// - 禁止事項の検査に書いたコマンド（`lint:colors` など）が、package.json の scripts にある
// - 「x.md の「見出し」」「x.md の COLOR-002」の形の参照が、本文のあるファイルを指している（部品と見本のページのコメントも見る）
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
const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts ?? {};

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
    // 検査に書いたコマンドが、package.json の scripts にある（RULES-006：ない検査を、あるように書かない）
    const command = m[3].match(/^`((?:check|lint):[a-z0-9-]+)`$/)?.[1];
    if (command && !(command in scripts)) errors.push(`${rel(path)}:${no} ${name} の検査 ${command} が、package.json の scripts にない`);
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

/* 3. 見出しと決まりの名前を挙げた参照 */
// ドキュメントを分けた後に、索引に残した「案内だけの見出し」を指したままの参照を落とす（#115、RULES-007）。
// 相対リンクの検査（2.）は、リンクの先のファイルと見出しがあるかしか見ないため、次の形を別に調べる。
//   a. `x.md の「見出し」`（[x.md](./x.md) でも、`x.md` でもよい。括弧は 「」 か 『』）：
//      先のファイルがあり、その見出しが本文を持ってある
//   b. `x.md の COLOR-002`：先のファイルがあり、その決まりが、先のファイルで決めてある
//   c. `[…](./x.md#見出し)`：先の見出しが、案内だけの見出しでない
// ドキュメントのほか、部品と見本のページのコードのコメントも調べる。コメントにも、決まりの場所を書くため。
// ドキュメントでは、形の例として書いたインラインのコード（`x.md の「見出し」` のように、ファイル名や決まりの名前のほかの文字を含むもの）は調べない

// 案内だけの見出し：本文が、ほかのファイルへのリンクを含む「…に書く。」の行だけでできている
const pointerLine = /\]\([^)\s]+\.md[^)]*\)[^。]*に書く。/;
const sectionsCache = new Map();
function sectionsOf(path) {
  if (!sectionsCache.has(path)) {
    const lines = proseLines(readFileSync(path, "utf8"));
    const heads = [];
    const seen = new Map();
    lines.forEach(({ line }, i) => {
      const m = line.match(/^(#{1,6}) (.*)$/);
      if (!m) return;
      // アンカーは、anchorsOf と同じく、同じ見出しの2つ目から -1、-2 を付ける
      const base = slug(m[2]);
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      heads.push({ level: m[1].length, title: m[2].replaceAll("`", ""), anchor: n === 0 ? base : `${base}-${n}`, i });
    });
    sectionsCache.set(
      path,
      heads.map((h, k) => {
        // 本文：次の、同じか上の段の見出しまで
        const next = heads.slice(k + 1).find(x => x.level <= h.level);
        const body = lines.slice(h.i + 1, next ? next.i : lines.length).map(l => l.line).filter(l => l.trim() !== "" && !/^#/.test(l));
        return { ...h, pointer: body.every(l => pointerLine.test(l)) };
      }),
    );
  }
  return sectionsCache.get(path);
}

// 素のファイル名（「layout/mobile.md」「docs/color.md」）の行き先：書いたファイルのフォルダから、ルートから、docs/ から、の順に探す。
// それでも見つからなければ、docs/ の中で同じ名前のファイルが1つだけのときに、それとみなす
function resolveBare(from, name) {
  const candidates = [join(dirname(from), name), join(root, name), join(docsDir, name)];
  const found = candidates.find(p => existsSync(p) && statSync(p).isFile());
  if (found) return found;
  const byName = docs.filter(d => d.endsWith(`/${name}`));
  return byName.length === 1 ? byName[0] : undefined;
}

// 決まりの名前 -> 決めてあるファイル
const ruleFile = new Map([...defined].map(([name, where]) => [name, join(root, where.split(":")[0])]));

function listCode(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : listCode(path);
    return /\.(tsx?|mjs)$/.test(entry.name) ? [path] : [];
  });
}
const codeFiles = ["components", "lib", "playground", ".storybook"].flatMap(d => listCode(join(root, d)));
const refFiles = [...files, ...codeFiles];

// ファイル名：[x.md](./x.md#…) か、素の x.md（バッククォートで囲んでもよい）
const fileRef = String.raw`(?:\[[^\]]*\]\(([^)\s#]+\.md)(?:#[^)]*)?\)|` + "`?" + String.raw`((?:[\w-]+\/)*[\w-]+\.md)` + "`?)";
const quote = String.raw`[「『]([^」』]+)[」』]`;
const quoteRef = new RegExp(String.raw`${fileRef}\s*の${quote}((?:(?:、|と)[「『][^」』]+[」』])*)`, "g");
const ruleName = "`?[A-Z0-9]+-\\d{3}`?";
const ruleRef = new RegExp(String.raw`${fileRef} ?の ?(${ruleName}(?:(?:、|と)${ruleName})*)`, "g");
const anchorRef = /\]\(([^)\s#]+\.md)#([^)\s]+)\)/g;

for (const path of refFiles) {
  const text = readFileSync(path, "utf8");
  const isDoc = path.endsWith(".md");
  const lines = isDoc ? proseLines(text) : text.split("\n").map((line, i) => ({ line, no: i + 1 }));
  for (const { line: raw, no } of lines) {
    const where = `${rel(path)}:${no}`;
    // ドキュメントでは、形の例として書いたインラインのコード（ファイル名か決まりの名前を含み、それだけではないもの）を外す。
    // ファイル名か決まりの名前だけのコードは参照として残し、見出しの中のコード（`text-xs` など）も残す
    const example = s => /\.md|[A-Z0-9]+-\d{3}/.test(s) && !/^`(?:[\w./-]+\.md|[A-Z0-9]+-\d{3})`$/.test(s);
    const line = isDoc ? raw.replace(/`[^`]*`/g, s => (example(s) ? "" : s)) : raw;
    const target = (href, bare) => (href ? join(dirname(path), decodeURI(href)) : resolveBare(path, bare));

    for (const m of line.matchAll(quoteRef)) {
      const file = target(m[1], m[2]);
      // リンクの先のファイルがないものは、2. で落とす。素のファイル名は、ここで落とす
      if (!file || !existsSync(file)) {
        if (!m[1]) errors.push(`${where} ${m[2]} というファイルがない`);
        continue;
      }
      const titles = [m[3], ...[...m[4].matchAll(/[「『]([^」』]+)[」』]/g)].map(x => x[1])].map(t => t.replaceAll("`", ""));
      const secs = sectionsOf(file);
      for (const title of titles) {
        const same = secs.filter(s => s.title === title);
        if (same.length === 0) errors.push(`${where} ${rel(file)} に見出し「${title}」がない`);
        else if (same.every(s => s.pointer)) errors.push(`${where} ${rel(file)} の「${title}」は案内だけの見出し。本文のあるファイルを挙げる`);
      }
    }

    for (const m of line.matchAll(ruleRef)) {
      const file = target(m[1], m[2]);
      if (!file || !existsSync(file)) {
        if (!m[1]) errors.push(`${where} ${m[2]} というファイルがない`);
        continue;
      }
      for (const name of m[3].match(/[A-Z0-9]+-\d{3}/g)) {
        const at = ruleFile.get(name);
        if (!at) errors.push(`${where} ${name} という決まりがない`);
        else if (at !== file) errors.push(`${where} ${name} は ${rel(file)} ではなく ${rel(at)} で決めてある`);
      }
    }

    if (!isDoc) continue;
    for (const m of raw.replace(/`[^`]*`/g, "").matchAll(anchorRef)) {
      const file = join(dirname(path), decodeURI(m[1]));
      if (!existsSync(file) || !statSync(file).isFile()) continue;
      const sec = sectionsOf(file).find(s => s.anchor === decodeURIComponent(m[2]));
      if (sec?.pointer) errors.push(`${where} リンク ${m[1]}#${m[2]} の先は案内だけの見出し。本文のあるファイルを指す`);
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
