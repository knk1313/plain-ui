// tokens/tokens.json を検査する。
// - 各トークンの形（kind、light、dark、on、usage）
// - on に並べた面に対するコントラスト比（基準は meta.kinds）
// - docs/color.md の表とのずれ（トークン名と用途）
// - 書体（font）の形と、docs/typography.md、package.json とのずれ
// 問題があれば一覧を出して終了コード1で終わる。

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SECTIONS = ["neutral", "semantic", "external"];
const FIELDS = new Set(["kind", "on", "usage"]); // これに MODES（light、dark）を足す
const errors = [];
const err = msg => errors.push(msg);
const isObject = v => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = v => typeof v === "string" && v.trim().length > 0;

// 先に進めない誤りは、ここまでの一覧を出して終える
function stop(msg) {
  err(msg);
  console.error(`tokens.json の検査：${errors.length}件の問題（先に進めないため、トークンの検査をしていない）`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}

/* 0. ファイルと meta */
let tokens;
try { tokens = JSON.parse(readFileSync(join(root, "tokens/tokens.json"), "utf8")); }
catch (e) { stop(`tokens/tokens.json を読めない（${e.message}）`); }
if (!isObject(tokens)) stop("tokens.json の中身をオブジェクトにする");
const meta = tokens.meta;
if (!isObject(meta)) stop("meta をオブジェクトにする");

// 生成側（build-tokens.mjs）は、light と dark の2モード、light が既定の形で固定している。
// 設定だけ変えても生成結果に反映されないので、ここで同じ前提を確かめる。
const MODES = ["light", "dark"];
const show = v => JSON.stringify(v);
if (show(meta.modes) !== show(MODES)) err(`meta.modes は ${show(MODES)} に固定している（今は ${show(meta.modes)}）。モードを増やすなら build-tokens.mjs も直す`);
if (meta.defaultMode !== "light") err(`meta.defaultMode は "light" に固定している（今は ${show(meta.defaultMode)}）。既定を変えるなら build-tokens.mjs も直す`);

const KINDS = meta.kinds;
if (!isObject(KINDS) || Object.keys(KINDS).length === 0) err("meta.kinds を、種類名をキーにしたオブジェクトにする");
else for (const [k, v] of Object.entries(KINDS)) {
  if (!isObject(v)) { err(`meta.kinds.${k} をオブジェクトにする`); continue; }
  const min = v.minContrast;
  if (!(min === null || (typeof min === "number" && Number.isFinite(min) && min >= 1)))
    err(`meta.kinds.${k}.minContrast を1以上の数か null にする`);
}
if (isObject(KINDS) && !(isObject(KINDS.surface) && KINDS.surface.minContrast === null))
  err("meta.kinds に、比を測らない surface（minContrast: null）がない。on の参照先に使う");

const docPath = isObject(meta.docs) ? meta.docs.color : undefined;
if (!isText(docPath)) err("meta.docs.color に docs/color.md の場所を書く");
else if (!existsSync(join(root, docPath))) err(`meta.docs.color の「${docPath}」が見つからない`);

if (errors.length) stop("meta を直してから、もう一度検査する");
for (const m of MODES) FIELDS.add(m);
const colorDoc = readFileSync(join(root, docPath), "utf8");

/* 色の計算 */
function parseHSL(value) {
  const num = String.raw`(\d+(?:\.\d+)?)`;
  const m = new RegExp(String.raw`^hsl\(\s*${num}\s+${num}%\s+${num}%\s*\)$`).exec(value ?? "");
  if (!m) return null;
  const [h, s, l] = m.slice(1).map(Number);
  if (![h, s, l].every(Number.isFinite)) return null;
  if (h >= 360 || s > 100 || l > 100) return null;
  return { h, s, l };
}
function luminance({ h, s, l }) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const [r, g, b] = [f(0), f(8), f(4)].map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/* 1. 形 */
const isNameList = v => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === "string" && x.length > 0);
const all = {};          // 形が正しいトークン
const broken = new Set(); // 形が壊れていて読み飛ばしたトークン
const sectionOf = section => {
  const v = tokens[section];
  if (v === undefined) return {};
  if (!isObject(v)) { err(`${section}: トークン名をキーにしたオブジェクトにする`); return {}; }
  return v;
};
for (const section of SECTIONS) {
  for (const [name, t] of Object.entries(sectionOf(section))) {
    if (all[name] || broken.has(name)) err(`${name}: 同じ名前のトークンが2つある`);
    if (!isObject(t)) { err(`${name}: 値を kind、light、dark などを持つオブジェクトにする`); broken.add(name); continue; }
    all[name] = { ...t, section };
    for (const key of Object.keys(t)) if (!FIELDS.has(key)) err(`${name}: 知らない項目 ${key}`);
    if (!KINDS[t.kind]) { err(`${name}: kind「${t.kind}」が meta.kinds にない`); continue; }
    for (const mode of MODES) if (!parseHSL(t[mode])) err(`${name}: ${mode} の値「${t[mode]}」が hsl(H S% L%) の形でない`);
    if (!isText(t.usage)) err(`${name}: usage を空でない文字列にする`);
    const measured = KINDS[t.kind].minContrast != null;
    if (measured && t.on === undefined) err(`${name}: kind が ${t.kind} なのに on がない`);
    else if (measured && !isNameList(t.on)) err(`${name}: on はトークン名の文字列を1つ以上並べた配列にする`);
    if (!measured && t.on !== undefined) err(`${name}: kind が ${t.kind} なので on は要らない`);
  }
}

/* 1b. 書体 */
const FONT_KEYS = new Set(["import", "sans"]);
const font = tokens.font;
if (!isObject(font)) err("font を、import と sans を持つオブジェクトにする");
else {
  for (const key of Object.keys(font)) if (!FONT_KEYS.has(key)) err(`font: 知らない項目 ${key}`);
  if (!isText(font.import)) err("font.import に、読み込むフォントのnpmのパッケージ名を書く");
  else {
    let pkg = {};
    try { pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")); } catch { err("package.json を読めない"); }
    if (!pkg.dependencies?.[font.import]) err(`font.import の「${font.import}」が package.json の dependencies にない`);
  }
  if (!isText(font.sans)) err("font.sans に、font-sans のフォントスタックを書く");
  const typoPath = isObject(meta.docs) ? meta.docs.typography : undefined;
  if (!isText(typoPath) || !existsSync(join(root, typoPath))) err("meta.docs.typography に docs/typography.md の場所を書く");
  else if (isText(font.sans)) {
    const row = /^\| [^|]+ \| `font-sans` \| ([^|]+) \|$/m.exec(readFileSync(join(root, typoPath), "utf8"));
    if (!row) err("typography.md の書体の表に font-sans の行がない");
    else if (!font.sans.includes(row[1].trim())) err(`font.sans に、typography.md の書体「${row[1].trim()}」が入っていない`);
  }
}

/* 2. コントラスト比 */
let checked = 0;
for (const [name, t] of Object.entries(all)) {
  const min = KINDS[t.kind]?.minContrast;
  if (min == null || !isNameList(t.on)) continue; // 形の誤りは上で報告済み
  for (const surface of t.on) {
    if (broken.has(surface)) continue; // 壊れていることは上で報告済み
    if (!all[surface]) { err(`${name}: on の「${surface}」というトークンがない`); continue; }
    if (all[surface].kind !== "surface") { err(`${name}: on の「${surface}」は kind が ${all[surface].kind} で、面（surface）ではない`); continue; }
    for (const mode of MODES) {
      const fg = parseHSL(t[mode]), bg = parseHSL(all[surface][mode]);
      if (!fg || !bg) continue;
      checked++;
      const r = contrast(fg, bg);
      if (r < min) err(`${name} / ${surface}（${mode}）: ${r.toFixed(2)}:1 で、基準の ${min}:1 に届かない`);
    }
  }
}

/* 3. docs/color.md とのずれ */
// 見出し「### ニュートラル」「### 操作と状態」の節ごとに、表の行を読む
const plain = s => s.replaceAll("`", "").trim();
function section(title) {
  const start = colorDoc.indexOf(`\n### ${title}\n`);
  if (start < 0) { err(`color.md に「### ${title}」の節がない`); return ""; }
  const rest = colorDoc.slice(start + 1);
  const end = rest.slice(1).search(/\n#{2,3} /);
  return end < 0 ? rest : rest.slice(0, end + 1);
}
const rowsOf = text => [...text.matchAll(/^\| `([^`]+)` \|(.*)\|$/gm)]
  .map(m => ({ key: m[1], cells: m[2].split("|").map(plain) }));

// ニュートラル：トークン | 用途 | Tailwindクラス
const docNeutral = new Map(rowsOf(section("ニュートラル")).map(r => [r.key, r.cells[0]]));

// 操作と状態：くくりの表（2列）、接尾辞の表（-で始まる）、個別の表（トークン名）
const stateRows = rowsOf(section("操作と状態"));
const groups = stateRows.filter(r => r.cells.length === 1).map(r => r.key);
const suffixes = stateRows.filter(r => r.cells.length === 2 && r.key.startsWith("-"));
const individual = stateRows.filter(r => r.cells.length === 2 && !r.key.startsWith("-"));
const docSemantic = new Map();
for (const g of groups) for (const s of suffixes) docSemantic.set(`${g}${s.key}`, s.cells[0]);
for (const r of individual) docSemantic.set(r.key, r.cells[0]);
for (const [section, doc] of [["neutral", docNeutral], ["semantic", docSemantic]]) {
  const json = isObject(tokens[section]) ? tokens[section] : {};
  for (const name of doc.keys()) if (!(name in json)) err(`${name}: color.md にあるが tokens.json の ${section} にない`);
  for (const name of Object.keys(json)) {
    if (!doc.has(name)) { err(`${name}: tokens.json の ${section} にあるが color.md にない`); continue; }
    const usage = all[name]?.section === section ? all[name].usage : undefined;
    if (!isText(usage)) continue; // 壊れたトークンや usage の誤りは上で報告済み
    if (usage !== doc.get(name)) err(`${name}: usage が color.md の用途と違う（json「${usage}」、md「${doc.get(name)}」）`);
  }
}

/* 結果 */
const count = Object.keys(all).length;
if (errors.length) {
  console.error(`tokens.json の検査：${errors.length}件の問題（トークン${count}個、比の組み合わせ${checked}件）`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log(`tokens.json の検査：問題なし（トークン${count}個、比の組み合わせ${checked}件）`);
