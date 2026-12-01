// アイコンの決まり（docs/icon.md）。
// 調べるのは、画面を描くコードのすべて（sets.code：部品、ストーリー、見本のページ）。
// アイコンは、次の2つとして見分ける。
//   - アイコンの読み込み元（lucide-react、@knk1313/plain-ui/icons、…/icons）から読み込んだ名前の要素。
//     読み込み元を持つファイルでは、LucideIcon の値を入れた変数の <Icon> も含める（Banner、StatCard などの書き方）
//   - viewBox="0 0 24 24" の <svg>（Lucide と同じグリッドで、画面の中に描いたアイコン）
// グラフの <svg>（viewBox がないか、24×24 でないもの）は、アイコンではないので見ない。
// 色のクラス（text-blue-600 など）は、色の決まり（lint:colors）で調べるので、ここでは属性で書いた色だけを見る

import { sets, read, jsxTags, strings, splitClass, stripComments, lineAt, allDependencies, root } from "./shared.mjs";
import { join } from "node:path";

const iconModule = /^(lucide-react(\/.*)?|@knk1313\/plain-ui\/icons|\.{1,2}\/(.*\/)?icons(\/index(\.js)?)?)$/;

// ファイルが読み込むモジュールの名前と、その位置
function imports(path) {
  const text = stripComments(read(path));
  const result = [];
  const re = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;
  for (const m of text.matchAll(re)) result.push({ source: m[1], line: lineAt(text, m.index) });
  return result;
}

// アイコンの読み込み元から読み込んだ名前
function iconNames(path) {
  const text = stripComments(read(path));
  const names = new Set();
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    if (!iconModule.test(m[2])) continue;
    for (const part of m[1].split(",")) {
      const name = part.trim().replace(/^type\s+/, "").split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  if (names.size) names.add("Icon");
  return names;
}

const gridSvg = tag => tag.name === "svg" && /\bviewBox=(?:"0 0 24 24"|'0 0 24 24'|\{["'`]0 0 24 24["'`]\})/.test(tag.attrs);

// アイコンの要素（読み込んだアイコンと、24×24 の <svg>）
function iconTags(path) {
  const names = iconNames(path);
  return jsxTags(path).filter(tag => names.has(tag.name) || gridSvg(tag));
}

// 属性を返す。"…"、'…'、{…}（中の { } の入れ子は1段まで）の形を読む。ないときは null。
// quoted は、引用符で囲んだ値（"…"、'…'）か。{…} のときの value は、式の文字
function attr(tag, name) {
  const m = tag.attrs.match(new RegExp(`(?:^|\\s)${name}(?:=(?:"([^"]*)"|'([^']*)'|\\{((?:[^{}]|\\{[^{}]*\\})*)\\}))?(?=[\\s/>]|$)`));
  if (!m) return null;
  return { value: m[1] ?? m[2] ?? m[3] ?? "", quoted: m[1] !== undefined || m[2] !== undefined };
}

// 属性の中のクラスの形の語（cn(…) の引数の文字列も含める）
function tagClasses(tag) {
  return tag.attrs.split(/[\s"'`{}(),]+/).filter(Boolean);
}

const allowedSize = new Set(["4", "5", "6", "[1.25em]"]);
const label = tag => `<${tag.name}>`;

export const rules = [
  {
    // 線の太さ：strokeWidth、absoluteStrokeWidth の属性と、stroke-1 のような太さのクラス。2 のままのものは通す
    id: "ICON-002",
    check: () =>
      sets.code.flatMap(file =>
        iconTags(file).flatMap(tag => {
          const found = [];
          const width = attr(tag, "strokeWidth");
          if (width !== null && !/^\s*["'`]?2["'`]?\s*$/.test(width.value)) found.push(width.quoted ? `strokeWidth="${width.value}"` : `strokeWidth={${width.value}}`);
          if (attr(tag, "absoluteStrokeWidth") !== null) found.push("absoluteStrokeWidth");
          for (const token of tagClasses(tag)) {
            const m = splitClass(token).utility.match(/^stroke-(\d+(?:\.\d+)?|\[[^\]]+\])$/);
            if (m && m[1] !== "2" && m[1] !== "[2]" && m[1] !== "[2px]") found.push(token);
          }
          return found.map(detail => ({ file, line: tag.line, detail: `${label(tag)} の ${detail}（線の太さは2にそろえる）` }));
        }),
      ),
  },
  {
    // 色の属性：color、stroke、fill に書いた、currentColor、none、transparent のほかの値。
    // 変数だけの式（fill={paint.fill}）は、値が分からないので見ない
    id: "ICON-006",
    check: () =>
      sets.code.flatMap(file =>
        iconTags(file).flatMap(tag =>
          ["color", "stroke", "fill"].flatMap(name => {
            const a = attr(tag, name);
            if (a === null) return [];
            // 引用符で囲んだ値はそのもの、{…} の式は、中の文字列だけを見る
            const values = a.quoted ? [a.value] : [...a.value.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map(m => m[1] ?? m[2] ?? m[3]);
            return values
              .filter(v => !/^(currentColor|none|transparent)$/.test(v.trim()))
              .map(v => ({ file, line: tag.line, detail: `${label(tag)} の ${name}="${v}"（トークンのクラスで色を付ける）` }));
          }),
        ),
      ),
  },
  {
    // 大きさの属性：読み込んだアイコンの size、width、height と、24×24 の <svg> の width、height
    id: "ICON-007",
    check: () =>
      sets.code.flatMap(file =>
        iconTags(file).flatMap(tag =>
          (gridSvg(tag) ? ["width", "height"] : ["size", "width", "height"])
            .filter(name => attr(tag, name) !== null)
            .map(name => ({ file, line: tag.line, detail: `${label(tag)} の ${name} の属性（size-* のクラスで指定する）` })),
        ),
      ),
  },
  {
    // 大きさのクラス：アイコンの要素に付けた size-*、w-*、h-* と、子の svg に付ける [&_svg]:size-* のようなクラス。
    // 通すのは 16px、20px、24px（4、5、6）と、文の中のアイコンの size-[1.25em]（docs/icon.md の「グリッドと線」）
    id: "ICON-008",
    check: () =>
      sets.code.flatMap(file => {
        const found = [];
        for (const tag of iconTags(file)) {
          for (const token of tagClasses(tag)) {
            const m = splitClass(token).utility.match(/^(size|w|h)-(.+)$/);
            if (m && !allowedSize.has(m[2])) found.push({ file, line: tag.line, detail: `${label(tag)} の ${token}（size-4、size-5、size-6 のどれかにする）` });
          }
        }
        for (const { value, line } of strings(file)) {
          for (const token of value.split(/\s+/)) {
            const { variants, utility } = splitClass(token);
            if (!variants.some(v => /svg/.test(v))) continue;
            const m = utility.match(/^(size|w|h)-(.+)$/);
            if (m && !allowedSize.has(m[2])) found.push({ file, line, detail: `${token}（子のアイコンの大きさは、size-4、size-5、size-6 のどれかにする）` });
          }
        }
        return found;
      }),
  },
  {
    // 画面の中に描いたアイコン：viewBox="0 0 24 24" の <svg>。描き足すアイコンは icons/ に置き、@knk1313/plain-ui/icons から読み込む。
    // icons/ は sets.code に入らないので、そこに置いたアイコンは見ない
    id: "ICON-009",
    check: () =>
      sets.code.flatMap(file =>
        jsxTags(file)
          .filter(gridSvg)
          .map(tag => ({ file, line: tag.line, detail: `viewBox="0 0 24 24" の <svg>（アイコンは @knk1313/plain-ui/icons から読み込む）` })),
      ),
  },
  {
    // 絵文字：コメントの外（文字列と JSX の文言）にある、絵文字として描かれる文字。
    // ©、™、→ のような、文字として描かれる記号は見ない（Emoji_Presentation か、絵文字の形を選ぶ U+FE0F が付いたものだけ）
    id: "ICON-011",
    check: () =>
      sets.code.flatMap(file => {
        const text = stripComments(read(file));
        return [...text.matchAll(/\p{Emoji_Presentation}|\p{Extended_Pictographic}️/gu)].map(m => ({ file, line: lineAt(text, m.index), detail: `絵文字の ${m[0]}（Lucide のアイコンを使う）` }));
      }),
  },
  {
    // Lucide のほかのアイコンのライブラリ：コードの読み込みと、package.json の依存
    id: "ICON-012",
    check: () => {
      const libraries = [
        /^react-icons(\/|$)/, /^@heroicons\//, /^heroicons$/, /^@tabler\/icons/, /^@phosphor-icons\//, /^phosphor-react$/, /^@fortawesome\//, /^@mui\/icons-material/,
        /^@radix-ui\/react-icons$/, /^@iconify\//, /^@iconify-icon\//, /^iconoir-react$/, /^@primer\/octicons-react$/, /^react-feather$/, /^feather-icons$/, /^@ant-design\/icons/,
        /^@remixicon\//, /^remixicon$/, /^@carbon\/icons-react$/, /^ionicons$/, /^@expo\/vector-icons$/, /^bootstrap-icons$/, /^react-bootstrap-icons$/, /^@mdi\//, /^unplugin-icons/, /^~icons\//,
      ];
      const isLibrary = name => libraries.some(re => re.test(name));
      const why = "アイコンは @knk1313/plain-ui/icons（Lucide）から読み込む";
      return [
        ...sets.code.flatMap(file => imports(file).filter(i => isLibrary(i.source)).map(i => ({ file, line: i.line, detail: `${i.source} を読み込む（${why}）` }))),
        ...Object.keys(allDependencies)
          .filter(isLibrary)
          .map(name => ({ file: join(root, "package.json"), detail: `${name}（${why}）` })),
      ];
    },
  },
];
