// tokens/tokens.json を検査する。
// - 各トークンの形（kind、light、dark、on、usage）
// - アクセントの段（palette）と、段を参照する切り替え（accent）の形
// - on に並べた面に対するコントラスト比（基準は meta.kinds）。白黒（mono）とすべてのアクセントの色で測る
// - docs/color.md の表とのずれ（トークン名と用途、グラフの系列の色、アクセントの切り替えと段の値）
// - 書体（font）の形と、docs/typography.md、package.json とのずれ
// 問題があれば一覧を出して終了コード1で終わる。

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SECTIONS = ["neutral", "semantic", "chart"];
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
// 索引（docs/color.md）と、話題ごとに分けたファイル（docs/color/*.md）をつなげて、1つの文書として読む。
// ファイルの終わりを節の終わりに数えるために、ファイルの間へ印の行を入れる（コードブロックの中の「# 」は見出しに数えない）
const FILE_BREAK = "\n<!--file-break-->\n";
const colorDocDir = join(root, docPath.replace(/\.md$/, ""));
const colorDoc = [readFileSync(join(root, docPath), "utf8"),
  ...(existsSync(colorDocDir) ? readdirSync(colorDocDir).filter(f => f.endsWith(".md")).sort().map(f => readFileSync(join(colorDocDir, f), "utf8")) : [])
].join(FILE_BREAK);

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

/* 1c. アクセントの段と切り替え */
// 生成側（build-tokens.mjs）は、既定を mono（neutral の値のまま）にし、
// 段の参照を「{色.段}」の形で読む前提で固定している。
const STEPS = isObject(meta.palette) && isNameList(meta.palette.steps) ? meta.palette.steps : null;
if (!STEPS) err("meta.palette.steps に、段の名前（\"50\" など）を明るい順に並べる");
const ACCENT = isObject(meta.accent) ? meta.accent : null;
const ACCENT_TOKENS = ACCENT && isNameList(ACCENT.tokens) ? ACCENT.tokens : [];
if (!ACCENT) err("meta.accent に、attribute、default、tokens を書く");
else {
  if (ACCENT.attribute !== "data-accent") err(`meta.accent.attribute は "data-accent" に固定している（今は ${show(ACCENT.attribute)}）。変えるなら build-tokens.mjs も直す`);
  if (ACCENT.default !== "mono") err(`meta.accent.default は "mono" に固定している（今は ${show(ACCENT.default)}）。既定を変えるなら build-tokens.mjs も直す`);
  if (!isNameList(ACCENT.tokens)) err("meta.accent.tokens に、アクセントで切り替えるトークン名を並べる");
  for (const name of ACCENT_TOKENS) {
    if (!isObject(tokens.neutral) || !(name in tokens.neutral)) err(`meta.accent.tokens の「${name}」が neutral にない`);
  }
}
const COLOR_NAME = /^[a-z][a-z0-9-]*$/; // data-accent の値と、CSSのセレクターにそのまま使う
const palette = isObject(tokens.palette) ? tokens.palette : (err("palette を、色の名前をキーにしたオブジェクトにする"), {});
for (const [color, ramp] of Object.entries(palette)) {
  if (!COLOR_NAME.test(color)) err(`palette.${color}: 色の名前は英小文字、数字、- だけにする`);
  if (!isObject(ramp)) { err(`palette.${color}: 段の名前をキーにしたオブジェクトにする`); continue; }
  if (!STEPS) continue;
  if (show(Object.keys(ramp)) !== show(STEPS)) err(`palette.${color}: 段を meta.palette.steps と同じ並び ${show(STEPS)} にする（今は ${show(Object.keys(ramp))}）`);
  let prev = null;
  for (const step of STEPS) {
    const c = parseHSL(ramp[step]);
    if (!c) { if (step in ramp) err(`palette.${color}.${step}: 値「${ramp[step]}」が hsl(H S% L%) の形でない`); prev = null; continue; }
    if (prev && luminance(c) >= luminance(prev.c)) err(`palette.${color}.${step}: ${prev.step} より暗くない。段は数が大きいほど暗くする`);
    prev = { step, c };
  }
}
// 「{色.段}」を、palette の値に読み替える。読めなければ null
const REF = /^\{([a-z][a-z0-9-]*)\.([0-9]+)\}$/;
const resolveRef = ref => {
  const m = REF.exec(ref ?? "");
  return m && isObject(palette[m[1]]) && parseHSL(palette[m[1]][m[2]]) ? palette[m[1]][m[2]] : null;
};
const accents = isObject(tokens.accent) ? tokens.accent : (err("accent を、色の名前をキーにしたオブジェクトにする"), {});
for (const [color, set] of Object.entries(accents)) {
  if (color === "mono") { err("accent.mono: mono は neutral の値をそのまま使うので、accent には書かない"); continue; }
  if (!COLOR_NAME.test(color)) err(`accent.${color}: 色の名前は英小文字、数字、- だけにする`);
  if (!isObject(set)) { err(`accent.${color}: トークン名をキーにしたオブジェクトにする`); continue; }
  if (show(Object.keys(set)) !== show(ACCENT_TOKENS)) err(`accent.${color}: 切り替えるトークンを meta.accent.tokens と同じ並び ${show(ACCENT_TOKENS)} にする（今は ${show(Object.keys(set))}）`);
  for (const [name, v] of Object.entries(set)) {
    if (!isObject(v)) { err(`accent.${color}.${name}: light と dark を持つオブジェクトにする`); continue; }
    for (const key of Object.keys(v)) if (!MODES.includes(key)) err(`accent.${color}.${name}: 知らない項目 ${key}`);
    for (const mode of MODES) {
      if (!REF.test(v[mode] ?? "")) err(`accent.${color}.${name}: ${mode} の値「${v[mode]}」が「{色.段}」の形でない`);
      else if (!resolveRef(v[mode])) err(`accent.${color}.${name}: ${mode} の「${v[mode]}」が palette にない`);
    }
  }
}

/* 2. コントラスト比 */
// 白黒（mono）と、accent のすべての色で測る。アクセントの色では、切り替えるトークンだけを段の値に置き換える
const ACCENT_NAMES = ["mono", ...Object.keys(accents).filter(c => c !== "mono")];
const valueOf = (name, mode, accent) => {
  const ref = accent === "mono" ? undefined : accents[accent]?.[name]?.[mode];
  return ref === undefined ? all[name][mode] : resolveRef(ref);
};
let checked = 0;
for (const [name, t] of Object.entries(all)) {
  const min = KINDS[t.kind]?.minContrast;
  if (min == null || !isNameList(t.on)) continue; // 形の誤りは上で報告済み
  for (const surface of t.on) {
    if (broken.has(surface)) continue; // 壊れていることは上で報告済み
    if (!all[surface]) { err(`${name}: on の「${surface}」というトークンがない`); continue; }
    if (all[surface].kind !== "surface") { err(`${name}: on の「${surface}」は kind が ${all[surface].kind} で、面（surface）ではない`); continue; }
    for (const accent of ACCENT_NAMES) {
      // どちらのトークンも切り替えない色では、mono と同じ値になるので測り直さない
      if (accent !== "mono" && !ACCENT_TOKENS.includes(name) && !ACCENT_TOKENS.includes(surface)) continue;
      for (const mode of MODES) {
        const fg = parseHSL(valueOf(name, mode, accent)), bg = parseHSL(valueOf(surface, mode, accent));
        if (!fg || !bg) continue;
        checked++;
        const r = contrast(fg, bg);
        if (r < min) err(`${name} / ${surface}（${mode}、${accent}）: ${r.toFixed(2)}:1 で、基準の ${min}:1 に届かない`);
      }
    }
  }
}

/* 2b. ヒートマップの段の見分けやすさ */
// 段（heatmap-1〜heatmap-5）は、段が進むほど面との差が大きくなるように並べ、隣り合う段どうしと、
// 1段目と置く面（background、card、popover）を、ライトとダークの両方で見分けられる比にする（docs/color/data-viz.md の「ヒートマップの段」）。
// 段の比は 3:1 に届かないので、セルの値は文字でも書く。この比は、色の濃さで大小の見当を付けるためのもの
const HEATMAP_STEP_MIN = 1.4;
const HEATMAP_SURFACE_MIN = 1.25;
const HEATMAP_SURFACES = ["background", "card", "popover"];
const heatSteps = Object.keys(all).filter(n => /^heatmap-\d+$/.test(n)).sort((a, b) => Number(a.slice(8)) - Number(b.slice(8)));
for (const mode of MODES) {
  heatSteps.forEach((name, i) => {
    const c = parseHSL(all[name][mode]);
    if (!c) return; // 形の誤りは上で報告済み
    const prevs = i === 0 ? HEATMAP_SURFACES : [heatSteps[i - 1]];
    const min = i === 0 ? HEATMAP_SURFACE_MIN : HEATMAP_STEP_MIN;
    for (const prev of prevs) {
      const p = parseHSL(all[prev]?.[mode]);
      if (!p) continue;
      checked++;
      const r = contrast(c, p);
      if (r < min) err(`${name} / ${prev}（${mode}）: ${r.toFixed(2)}:1 で、段を見分ける基準の ${min}:1 に届かない`);
    }
    // 段が進むほど、置く面（card）との差を大きくする
    const card = parseHSL(all.card?.[mode]);
    const prevC = i > 0 ? parseHSL(all[heatSteps[i - 1]][mode]) : null;
    if (card && prevC && contrast(c, card) <= contrast(prevC, card)) err(`${name}（${mode}）: ${heatSteps[i - 1]} より card との差が大きくない。段は進むほど面との差を大きくする`);
  });
}

/* 3. docs/color.md とのずれ */
// 見出し「ニュートラル」「操作と状態」などの節ごとに、表の行を読む
const plain = s => s.replaceAll("`", "").trim();
// コードブロックの中の行は、見出しとして数えない
const colorLines = (() => {
  let fence = false;
  return colorDoc.split("\n").map(line => {
    if (line.startsWith("```")) fence = !fence;
    const heading = fence ? null : line.match(/^(#{1,6}) (.*)$/);
    return { line, level: heading ? heading[1].length : 0, title: heading?.[2], fileBreak: line === FILE_BREAK.trim() };
  });
})();
function section(title) {
  // 節の見出しは、「# 」「## 」「### 」のどれでもよい
  const start = colorLines.findIndex(l => l.level >= 1 && l.level <= 3 && l.title === title);
  if (start < 0) { err(`color.md と color/ の中に「${title}」の節がない`); return ""; }
  const level = colorLines[start].level;
  // 節の終わりは、同じか上の段の次の見出し、「## 禁止事項」、次のファイルの始まり（印の行）のどれか。
  // 下の段の見出し（「# ニュートラル」の下の「## 面」など）は、節の中に含める
  const rest = colorLines.slice(start + 1);
  const end = rest.findIndex(l => l.fileBreak || (l.level >= 1 && (l.level <= level || l.title === "禁止事項")));
  return [colorLines[start], ...(end < 0 ? rest : rest.slice(0, end))].map(l => l.line).join("\n");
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
// グラフの系列とヒートマップの段：トークン | 用途 | Tailwindクラス（どちらも tokens.json の chart に置く）
const docChart = new Map([...rowsOf(section("グラフの系列")), ...rowsOf(section("ヒートマップの段"))].map(r => [r.key, r.cells[0]]));
for (const [section, doc] of [["neutral", docNeutral], ["semantic", docSemantic], ["chart", docChart]]) {
  const json = isObject(tokens[section]) ? tokens[section] : {};
  for (const name of doc.keys()) if (!(name in json)) err(`${name}: color.md にあるが tokens.json の ${section} にない`);
  for (const name of Object.keys(json)) {
    if (!doc.has(name)) { err(`${name}: tokens.json の ${section} にあるが color.md にない`); continue; }
    const usage = all[name]?.section === section ? all[name].usage : undefined;
    if (!isText(usage)) continue; // 壊れたトークンや usage の誤りは上で報告済み
    if (usage !== doc.get(name)) err(`${name}: usage が color.md の用途と違う（json「${usage}」、md「${doc.get(name)}」）`);
  }
}

// アクセント：切り替えの表（data-accent | 色 | トークンとモードごとの段）と、段の表（段 | 色ごとの値）
// 行の先頭が数なら段の表、そうでなければ切り替えの表として読む。段の参照は、表では「blue-600」の形で書く
const accentText = section("アクセント");
const accentRows = rowsOf(accentText);
const docSwitch = new Map(accentRows.filter(r => !/^\d+$/.test(r.key)).map(r => [r.key, r.cells.slice(1)]));
const docSteps = new Map(accentRows.filter(r => /^\d+$/.test(r.key)).map(r => [r.key, r.cells]));
for (const color of ACCENT_NAMES) if (!docSwitch.has(color)) err(`accent の ${color}: color/foundation.md の「アクセント」の切り替えの表にない`);
for (const color of docSwitch.keys()) if (!ACCENT_NAMES.includes(color)) err(`${color}: color.md のアクセントの切り替えの表にあるが tokens.json の accent にない`);
for (const color of ACCENT_NAMES) {
  if (color === "mono" || !docSwitch.has(color) || !isObject(accents[color])) continue;
  const cells = docSwitch.get(color);
  ACCENT_TOKENS.forEach((name, i) => MODES.forEach((mode, j) => {
    const ref = REF.exec(accents[color][name]?.[mode] ?? "");
    if (!ref) return; // 形の誤りは上で報告済み
    const want = `${ref[1]}-${ref[2]}`, got = cells[i * MODES.length + j];
    if (got !== want) err(`accent.${color}.${name}（${mode}）: color.md の表は「${got}」、tokens.json は「${want}」`);
  }));
}
if (STEPS) {
  for (const step of STEPS) if (!docSteps.has(step)) err(`段 ${step}: color.md の段の表にない`);
  for (const step of docSteps.keys()) if (!STEPS.includes(step)) err(`段 ${step}: color.md の段の表にあるが meta.palette.steps にない`);
  const head = /^\| 段 \|(.*)\|$/m.exec(accentText);
  const docColors = head ? head[1].split("|").map(plain) : [];
  if (show(docColors) !== show(Object.keys(palette))) err(`color.md の段の表の列 ${show(docColors)} を、palette の色 ${show(Object.keys(palette))} と同じ並びにする`);
  else for (const [step, cells] of docSteps) docColors.forEach((color, i) => {
    const v = palette[color]?.[step];
    if (isText(v) && cells[i] !== v) err(`palette.${color}.${step}: color.md の段の表は「${cells[i]}」、tokens.json は「${v}」`);
  });
}

/* 結果 */
const count = Object.keys(all).length;
if (errors.length) {
  console.error(`tokens.json の検査：${errors.length}件の問題（トークン${count}個、比の組み合わせ${checked}件）`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log(`tokens.json の検査：問題なし（トークン${count}個、比の組み合わせ${checked}件）`);
