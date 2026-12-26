// リント（scripts/lint.mjs）の分野ごとのルールが使う、共通の道具。
// 依存パッケージを使わず、Node.js に入っているモジュールだけで読む（RULES-004）。
// ソースの構文木は作らず、文字列とクラスの並びを、行の番号つきで取り出して調べる。

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

// パッケージの場所。決まりのドキュメント（docs/）と tokens/tokens.css は、ここから読む
export const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
// 使う側のプロジェクトを調べるとき（scripts/plain-ui-lint.mjs）は、調べるフォルダの一覧が PLAIN_UI_LINT_TARGETS に入る
const targets = process.env.PLAIN_UI_LINT_TARGETS ? JSON.parse(process.env.PLAIN_UI_LINT_TARGETS) : null;
export const consumer = targets !== null;
// 調べるコードの場所。package.json もここから読む。使う側では、コマンドを実行したフォルダにする
export const root = consumer ? process.cwd() : packageRoot;
export const rel = path => relative(root, path);

// 使う側では、ビルドの出力と、. で始まるフォルダ（.git、.next など）も読まない
const skipped = name => ["node_modules", "dist", "storybook-static"].includes(name) || (consumer && (["build", "out", "coverage"].includes(name) || name.startsWith(".")));
function walk(dir, test) {
  if (!existsSync(dir)) return [];
  if (!statSync(dir).isDirectory()) return test(basename(dir)) ? [dir] : [];
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return skipped(entry.name) ? [] : walk(path, test);
    return test(entry.name) ? [path] : [];
  });
}

// 使う側では、.js と .jsx のコードも読む。設定のファイル（vite.config.ts など）は、画面を描くコードではないので読まない
const isSource = name =>
  (consumer ? /\.(tsx?|jsx?|mjs)$/.test(name) && !/\.config\.[cm]?[jt]s$/.test(name) : /\.(tsx?|mjs)$/.test(name)) && !name.endsWith(".d.ts");
const isTest = path => (consumer ? /\.(test|spec)\.[jt]sx?$/ : /\.test\.tsx?$/).test(path);
const isStory = path => (consumer ? /\.stories\.[jt]sx?$/ : /\.stories\.tsx?$/).test(path);

// 使う側の組。部品の本体はないので、ストーリーのほかは、すべて画面を描くコードとして調べる
function consumerSets() {
  const files = targets.flatMap(dir => walk(dir, name => isSource(name) || name.endsWith(".css") || name.endsWith(".html")));
  const code = files.filter(p => isSource(basename(p)) && !isTest(p));
  return {
    components: [],
    stories: code.filter(isStory),
    playground: code.filter(p => !isStory(p)),
    css: files.filter(p => p.endsWith(".css")),
    html: files.filter(p => p.endsWith(".html")),
  };
}

// 調べるファイルの組。テストは、わざと決まりから外れた形を描いて確かめることがあるので、どの組にも入れない
export const sets = consumer
  ? consumerSets()
  : {
      // 部品の本体（components/ と lib/）。配る部品なので、決まりをいちばん強く守る
      components: [...walk(join(root, "components"), isSource), ...walk(join(root, "lib"), isSource)].filter(p => !isTest(p) && !isStory(p)),
      // ストーリー。部品の使い方の見本なので、使う側と同じ決まりを守る
      stories: [...walk(join(root, "components"), isSource), ...walk(join(root, "playground"), isSource)].filter(isStory),
      // 見本のページ（playground/*/src）
      playground: walk(join(root, "playground"), isSource).filter(p => /\/src\//.test(p) && !isTest(p)),
      // CSS（部品のスタイルと、見本のページと Storybook のスタイル）。tokens.css は生成物なので入れない
      css: [...walk(join(root, "playground"), n => n.endsWith(".css")), ...walk(join(root, ".storybook"), n => n.endsWith(".css")), ...walk(join(root, "components"), n => n.endsWith(".css"))],
    };
// 画面を描くコードのすべて（部品、ストーリー、見本のページ）
sets.code = [...sets.components, ...sets.stories, ...sets.playground];

const textCache = new Map();
export function read(path) {
  if (!textCache.has(path)) textCache.set(path, readFileSync(path, "utf8"));
  return textCache.get(path);
}

// 位置（文字の番号）から行の番号（1から）を返す。
// 決まりごとに同じファイルを何度も調べるので、改行の位置は、本文ごとに1回だけ数えて覚えておく
const newlineCache = new Map();
export function lineAt(text, index) {
  let newlines = newlineCache.get(text);
  if (!newlines) {
    newlines = [];
    for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) newlines.push(i);
    newlineCache.set(text, newlines);
  }
  // index より前にある改行の数を、二分探索で求める
  let low = 0;
  let high = newlines.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (newlines[middle] < index) low = middle + 1;
    else high = middle;
  }
  return low + 1;
}

// コメントを、同じ長さの空白に置き換える（行の番号を変えない）。文字列の中の // や /* は残す。
// ' と " の文字列は、改行で終える。JSX の文の中の「Don't」や、正規表現の中の引用符を文字列の始まりと読んでも、
// 読み違いをその行だけにとどめる（` のテンプレートは、改行をまたげる）。
// 決まりごとに同じ本文を読むので、結果を覚えておく
const strippedCache = new Map();
export function stripComments(text) {
  if (!strippedCache.has(text)) strippedCache.set(text, blankComments(text));
  return strippedCache.get(text);
}
function blankComments(text) {
  let out = "";
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const c = text[i];
    const next = text[i + 1];
    if (quote) {
      out += c;
      if (c === "\\") {
        out += next ?? "";
        i += 2;
        continue;
      }
      if (c === quote || (c === "\n" && quote !== "`")) quote = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      out += c;
      i++;
      continue;
    }
    if (c === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") {
        out += " ";
        i++;
      }
      continue;
    }
    if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? text.length : end + 2;
      for (; i < stop; i++) out += text[i] === "\n" ? "\n" : " ";
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// 文字列の値を、行の番号つきで返す（"…"、'…'、`…` の固定の部分）。コメントの中は見ない。
// index は、ファイルの中の開きの引用符の位置（文字の番号）。jsxTags の index と end と比べて、どの要素の中かを調べられる
export function strings(path) {
  const text = stripComments(read(path));
  return stringsIn(text).map(({ value, index, outer }) => ({ value, line: lineAt(text, index), quote: text[index], index, outer }));
}

// 文字列の値と、開きの引用符の位置を、出てくる順に返す。
// テンプレートの ${…} は、空白に置き換えて、前後の固定の部分だけを1つの文字列として返す。
// ${…} の中の文字列（`p-4 ${open ? "bg-card" : ""}` の "bg-card"）は、別の文字列として、その後に返す。
// outer は、その文字列を ${…} の中に持つ、いちばん外側のテンプレートの位置（なければ undefined）
const plainString = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/gsy;
export function stringsIn(text) {
  const result = [];
  const unclosed = new Set(); // 閉じていないと分かった ` の位置。読み直すたびに、終わりまで調べ直さない
  // i の位置から読み、読み終わりの次の位置を返す。closer を渡すと、対になる closer（} か `）で止まり、見つからなければ -1 を返す
  const scanCode = (i, closer) => {
    let depth = 0;
    while (i < text.length) {
      const c = text[i];
      if (c === '"' || c === "'") {
        plainString.lastIndex = i;
        const m = plainString.exec(text);
        if (m) result.push({ value: m[1] ?? m[2], index: i });
        i += m ? m[0].length : 1;
      } else if (c === "`") i = scanTemplate(i);
      else if (closer && c === closer && depth-- === 0) return i + 1;
      else {
        if (c === "{") depth++;
        i++;
      }
    }
    return -1;
  };
  const scanTemplate = start => {
    if (unclosed.has(start)) return start + 1;
    const at = result.length;
    result.push({ value: "", index: start });
    let value = "";
    let i = start + 1;
    while (i < text.length && text[i] !== "`") {
      if (text[i] === "$" && text[i + 1] === "{") {
        value += " ";
        i = scanCode(i + 2, "}");
        if (i < 0) break;
      } else {
        const length = text[i] === "\\" ? 2 : 1;
        value += text.slice(i, i + length);
        i += length;
      }
    }
    if (i >= 0 && i < text.length) {
      result[at].value = value;
      for (let k = at + 1; k < result.length; k++) result[k].outer = start;
      return i + 1;
    }
    // 閉じていない ` は、文字列の始まりではない（JSX の文の中の ` など）。読みかけたものを捨て、次の文字から読み直す
    result.length = at;
    unclosed.add(start);
    return start + 1;
  };
  scanCode(0, null);
  return result;
}

// Tailwind のクラスの形の語を、行の番号つきで返す。文字列を空白で区切り、クラスの形のものだけを残す。
// 画面の文言のような、クラスでない文字列も混ざるので、各ルールは、決まった形（bg-blue-500 など）だけを探す。
// 既定では、- も : も [ もない語（italic、uppercase など）は、英語の文言と見分けられないので返さない。
// そうした語を名指しで探すルールは、{ bare: true } で、その語も返させる。
// そのときも、- のない語は、クラスを書く場所（className の値と、cn、clsx、cva、twMerge の引数）の中の文字列だけから返す。
// 説明の文（description="Use rounded corners"）の英語の語を、クラスと読まないため。変数に入れたクラスの - のない語は見ない
function classSites(text) {
  const sites = [];
  for (const m of text.matchAll(/\bclassName\s*=\s*|\b(?:cn|clsx|cva|twMerge)\s*\(/g)) {
    let i = m.index + m[0].length;
    const open = m[0].endsWith("(") ? "(" : text[i];
    if (open === '"' || open === "'") {
      const end = text.indexOf(open, i + 1);
      sites.push([i, end < 0 ? i : end]);
      continue;
    }
    const close = open === "(" ? ")" : open === "{" ? "}" : null;
    if (!close) continue;
    if (open === "{") i++;
    let depth = 1;
    let quote = null;
    const start = i;
    for (; i < text.length && depth > 0; i++) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === open) depth++;
      else if (c === close) depth--;
    }
    sites.push([start, i]);
  }
  return sites;
}

// !important は、頭（!bg-card）にも、Tailwind CSS v4 の書き方で終わり（bg-card!）にも付く
const classShape = /^!?-?(?:[a-z0-9@*[\]]+[a-z0-9@*[\]().%#/_,='"&>~+-]*:)*!?-?[a-z@[][a-z0-9[\]().%#/_,:='"&>~+-]*!?$/;
export function classes(path, { bare = false } = {}) {
  const result = [];
  const sites = bare ? classSites(stripComments(read(path))) : [];
  for (const { value, line, index } of strings(path)) {
    const inSite = bare && sites.some(([a, b]) => index >= a && index <= b);
    for (const token of value.split(/\s+/)) {
      if (!token || !classShape.test(token)) continue;
      if (/[-:[]/.test(token) || inSite) result.push({ token, line });
    }
  }
  return result;
}

// クラスを、条件（hover:、md: など）と本体に分ける。[&_svg]:size-4、supports-[display:grid]:grid のような角括弧の条件も1つの条件として扱う。
// has-[input:focus-visible]: や has-[input[aria-invalid=true]]: のような、名前の後ろの角括弧（1段の入れ子まで）も条件に含める。
// text-(length:--x) のような丸括弧の中の : は、条件の区切りではない
export function splitClass(token) {
  const variants = [];
  let rest = token;
  for (;;) {
    const m = rest.match(/^((?:\[(?:[^[\]]|\[[^\]]*\])*\]|\([^)]*\)|[^:[\]()])+):(.*)$/);
    if (!m) break;
    variants.push(m[1]);
    rest = m[2];
  }
  const important = rest.startsWith("!") || rest.endsWith("!");
  if (important) rest = rest.replace(/^!|!$/g, "");
  const negative = rest.startsWith("-");
  if (negative) rest = rest.slice(1);
  return { variants, utility: rest, important, negative };
}

// JSX の要素の開きタグを、行の番号つきで返す（<div className="…" onClick={…}> の名前と属性の文字列）。
// 属性の中の { } は入れ子を数えて読み飛ばす。完全な構文解析ではないので、ルールは名前と属性の有無だけを見る。
// index は < の位置、end は閉じの > の位置（文字の番号）
export function jsxTags(path) {
  const text = stripComments(read(path));
  const result = [];
  const re = /<([A-Za-z][\w.]*)(?=[\s/>])/g;
  for (const m of text.matchAll(re)) {
    // 型の引数（Array<string>）や比較（a < b）を除く：直前が識別子なら JSX ではない
    const before = text.slice(Math.max(0, m.index - 1), m.index);
    if (/[\w)\]]/.test(before)) continue;
    let i = m.index + m[0].length;
    let depth = 0;
    let quote = null;
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote || (c === "\n" && quote !== "`")) quote = null;
        continue;
      }
      if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === ">" && depth === 0) break;
    }
    // index は < の位置、end は開きタグを閉じる > の位置（コメントを空白にした文字列の上の位置。read(path) と同じ位置になる）
    result.push({ name: m[1], attrs: text.slice(m.index + m[0].length, i), line: lineAt(text, m.index), index: m.index, end: i });
  }
  return result;
}

// 開きタグの属性の文字列（jsxTags の attrs）を、名前 -> 値の Map にする。値は、"…" と '…' なら中の文字、
// {…} なら { } ごとの式（入れ子を数える）、値のない属性（disabled）なら true。{...props} は読み飛ばす。
// 値が文字だけの式（{"number"}）かを知るには、jsxLiteral を使う
export function jsxAttrs(attrs) {
  const result = new Map();
  let i = 0;
  // { … } の終わりの位置を返す。中の文字列の { } は数えない
  const skipBraces = from => {
    let d = 0;
    let quote = null;
    for (let j = from; j < attrs.length; j++) {
      const c = attrs[j];
      if (quote) {
        if (c === "\\") j++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "{") d++;
      else if (c === "}" && --d === 0) return j;
    }
    return attrs.length;
  };
  while (i < attrs.length) {
    const c = attrs[i];
    if (/[\s/]/.test(c)) {
      i++;
      continue;
    }
    if (c === "{") {
      i = skipBraces(i) + 1;
      continue;
    }
    const m = attrs.slice(i).match(/^[\w:.-]+/);
    if (!m) {
      i++;
      continue;
    }
    const key = m[0];
    i += key.length;
    while (/\s/.test(attrs[i] ?? "")) i++;
    if (attrs[i] !== "=") {
      result.set(key, true);
      continue;
    }
    i++;
    while (/\s/.test(attrs[i] ?? "")) i++;
    const q = attrs[i];
    if (q === '"' || q === "'") {
      const close = attrs.indexOf(q, i + 1);
      result.set(key, attrs.slice(i + 1, close < 0 ? attrs.length : close));
      i = close < 0 ? attrs.length : close + 1;
    } else if (q === "{") {
      const close = skipBraces(i);
      result.set(key, `{${attrs.slice(i + 1, close).trim()}}`);
      i = close + 1;
    } else i++;
  }
  return result;
}

// 属性の値が文字（"…"）か、文字だけの式（{"…"}、{`…`}、{1}）なら、その文字を返す。ほかの式と値のない属性は null
export function jsxLiteral(value) {
  if (typeof value !== "string") return null;
  if (!value.startsWith("{")) return value;
  const inner = value.slice(1, -1).trim();
  const m = inner.match(/^(["'`])((?:(?!\1)[^\\$]|\\.)*)\1$/s) ?? inner.match(/^()(-?\d+(?:\.\d+)?)$/);
  return m ? m[2] : null;
}

// 要素の中の文言を返す（開きタグの後から、同じ名前の閉じタグまで）。中のタグは消し、{"…"} の文字列は中の文字にし、
// ほかの {…} の式は消す。自分で閉じるタグ（<Button />）は null。入れ子の同じ名前の要素は数えない
export function jsxChildrenText(path, tag) {
  const text = stripComments(read(path));
  if (text[tag.end - 1] === "/") return null;
  const close = text.indexOf(`</${tag.name}>`, tag.end);
  if (close < 0) return null;
  let inner = text
    .slice(tag.end + 1, close)
    .replace(/\{\s*(["'`])((?:(?!\1)[^\\$]|\\.)*)\1\s*\}/g, "$2")
    .replace(/<[^>]*>/g, " ");
  // 入れ子の式（{open && (<p>{text}</p>)}）は、内側から消す
  for (let prev = ""; prev !== inner; ) [prev, inner] = [inner, inner.replace(/\{[^{}]*\}/g, " ")];
  return inner.replace(/\s+/g, " ").trim();
}

// JSX の要素の中の文言（> と < の間で、{ } の外の文字）を、行の番号つきで返す
export function jsxTexts(path) {
  const text = stripComments(read(path));
  const result = [];
  for (const m of text.matchAll(/>([^<>{}]*[^\s<>{}][^<>{}]*)</g)) {
    const value = m[1].trim();
    // 型の引数や比較の式の一部（a > b && c < d）を除く：日本語か、英字の語を含むものだけ
    if (!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]|[A-Za-z]{2,}/u.test(value)) continue;
    if (/[;=&|]/.test(value)) continue;
    result.push({ value, line: lineAt(text, m.index + 1) });
  }
  return result;
}

// package.json
// 使う側で package.json のないフォルダを調べるときは、依存パッケージの決まりを調べない
export const pkg = existsSync(join(root, "package.json")) ? JSON.parse(readFileSync(join(root, "package.json"), "utf8")) : {};
export const allDependencies = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
