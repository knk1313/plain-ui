// 文字の決まり（docs/typography.md）。
// クラスと JSX の属性は、画面を描くコードのすべて（部品、ストーリー、見本のページ）で調べる。
// CSS の宣言（font-size、font-family など）は、CSS のファイル（sets.css）で調べる。tokens.css は生成物で、
// font-sans と font-mono の書体を結び付ける場所なので、sets.css に入っていない。

import { classes, jsxTags, lineAt, read, sets, splitClass, stripComments } from "./shared.mjs";

const utilities = function* (options) {
  for (const file of sets.code) {
    for (const { token, line } of classes(file, options)) yield { file, line, token, utility: splitClass(token).utility };
  }
};
const byClass = (id, test, why, options) => ({
  id,
  check: () =>
    [...utilities(options)].filter(({ utility }) => test(utility)).map(({ file, line, token }) => ({ file, line, detail: `${token}（${why}）` })),
});

// JSX の style={{ … }} の中の名前（fontSize など）と、SVG の属性（fontSize=、font-size=）
function jsxStyles(names) {
  const re = new RegExp(`(?:^|[\\s{,])(${names.join("|")})\\s*([:=])\\s*([^,}\\n]*)`, "g");
  return sets.code.flatMap(file =>
    jsxTags(file).flatMap(({ name, attrs, line }) => {
      const found = [];
      for (const m of attrs.matchAll(re)) {
        // fontSize= の形は、SVG の要素（小文字の名前）の属性だけを見る。部品の props の fontSize= は、文字の大きさの直接の指定とは限らない
        if (m[2] === "=" && !/^[a-z]/.test(name)) continue;
        // 属性はタグの名前の後ろから始まるので、属性の中の行の番号を足す
        found.push({ file, line: line + (attrs.slice(0, m.index).match(/\n/g)?.length ?? 0), name: m[1], value: m[3].replace(/^\{/, "").trim() });
      }
      return found;
    }),
  );
}

// CSS の宣言
function cssDeclarations(property) {
  const re = new RegExp(`(?:^|[\\s;{])(${property})\\s*:\\s*([^;}]*)`, "g");
  return sets.css.flatMap(file => {
    const text = stripComments(read(file));
    return [...text.matchAll(re)].map(m => ({ file, line: lineAt(text, m.index), value: m[2].trim() }));
  });
}

// 文字の大きさの任意値（text-[15px]、text-[0.8rem]、text-[length:…]、text-(length:--x)）。
// text-[#fff] のような色の任意値は、色の決まりで見る
const arbitrarySize = u => /^text-\[(length:.*|[\d.]+(px|rem|em|pt|%|vw|vh|vmin|vmax|cqw|cqi)?|(calc|clamp|min|max)\(.*)\]$/.test(u) || /^text-\(length:.*\)$/.test(u);
// 太さの任意値（font-[600]、font-[weight:…]、font-(weight:--x)）
const arbitraryWeight = u => /^font-\[(\d+|weight:.*)\]$/.test(u) || /^font-\(weight:.*\)$/.test(u);
// 入力欄（中の文字を text-base にする要素）と、文字を入れない種類の input
const inputTags = new Set(["input", "textarea", "select", "Input", "Textarea", "Select", "SearchField", "NumberField", "TimeField", "PasswordInput", "TokenInput", "OtpInput"]);
const noTextTypes = /\btype=["'{]?["']?(checkbox|radio|range|hidden|file|color|submit|button|reset|image)\b/;

export const rules = [
  {
    // 文字の大きさの任意値のクラスと、style の fontSize と、SVG の fontSize 属性と、CSS の font-size
    id: "TYPOGRAPHY-001",
    check: () => [
      ...[...utilities()].filter(({ utility }) => arbitrarySize(utility)).map(({ file, line, token }) => ({ file, line, detail: `${token}（サイズの表のクラスから選ぶ）` })),
      ...jsxStyles(["fontSize", "font-size"]).map(({ file, line, name, value }) => ({ file, line, detail: `${name}: ${value}（サイズの表のクラスから選ぶ）` })),
      ...cssDeclarations("font-size").map(({ file, line, value }) => ({ file, line, detail: `font-size: ${value}（サイズの表のクラスから選ぶ）` })),
    ],
  },
  {
    // tracking-*（既定の値に戻すだけの tracking-normal は除く）と、style の letterSpacing と、CSS の letter-spacing
    id: "TYPOGRAPHY-002",
    check: () => [
      ...[...utilities()].filter(({ utility }) => /^tracking-/.test(utility) && utility !== "tracking-normal").map(({ file, line, token }) => ({ file, line, detail: `${token}（字間は既定のまま使う）` })),
      ...jsxStyles(["letterSpacing", "letter-spacing"]).map(({ file, line, name, value }) => ({ file, line, detail: `${name}: ${value}（字間は既定のまま使う）` })),
      ...cssDeclarations("letter-spacing").map(({ file, line, value }) => ({ file, line, detail: `letter-spacing: ${value}（字間は既定のまま使う）` })),
    ],
  },
  {
    // 書体：font-sans と font-mono のほかの書体のクラス（font-serif、font-['…']、font-(family-name:…)）と、
    // style の fontFamily と、SVG の fontFamily 属性と、CSS の font-family。
    // 太さの任意値（font-[600]）は TYPOGRAPHY-008 で見る。font-mono を使ってよい場面（TYPOGRAPHY-004）は、レビューで見る
    id: "TYPOGRAPHY-003",
    check: () => [
      ...[...utilities()]
        .filter(({ utility }) => utility === "font-serif" || (/^font-[[(]/.test(utility) && !arbitraryWeight(utility)))
        .map(({ file, line, token }) => ({ file, line, detail: `${token}（書体は font-sans か font-mono で選ぶ）` })),
      ...jsxStyles(["fontFamily", "font-family"]).map(({ file, line, name, value }) => ({ file, line, detail: `${name}: ${value}（書体は font-sans か font-mono で選ぶ）` })),
      ...cssDeclarations("font-family").map(({ file, line, value }) => ({ file, line, detail: `font-family: ${value}（書体は font-sans か font-mono で選ぶ）` })),
    ],
  },
  {
    // 斜体：italic のクラスと、style の fontStyle と、CSS の font-style: italic / oblique。
    // ブラウザが斜体で描く要素（em、i、cite、var、dfn、address）も、not-italic を付けないかぎり斜体になるので数える
    id: "TYPOGRAPHY-005",
    check: () => [
      ...[...utilities({ bare: true })].filter(({ utility }) => utility === "italic").map(({ file, line, token }) => ({ file, line, detail: `${token}（強調は太さで表す）` })),
      ...jsxStyles(["fontStyle", "font-style"])
        .filter(({ value }) => /italic|oblique/.test(value))
        .map(({ file, line, name, value }) => ({ file, line, detail: `${name}: ${value}（強調は太さで表す）` })),
      ...cssDeclarations("font-style")
        .filter(({ value }) => /italic|oblique/.test(value))
        .map(({ file, line, value }) => ({ file, line, detail: `font-style: ${value}（強調は太さで表す）` })),
      ...sets.code.flatMap(file =>
        jsxTags(file)
          .filter(({ name, attrs }) => ["em", "i", "cite", "var", "dfn", "address"].includes(name) && !/\bnot-italic\b/.test(attrs))
          .map(({ name, line }) => ({ file, line, detail: `<${name}>（ブラウザが斜体で描く。強調は <strong> と太さで表す）` })),
      ),
    ],
  },
  {
    // 入力欄の要素（input、textarea、select と、それを包む部品）のタグに、text-sm か text-xs を書いたもの。
    // 部品の中で変数に入れたクラス（inputStyle など）はタグの外にあるので、ここでは見ない
    id: "TYPOGRAPHY-006",
    check: () =>
      sets.code.flatMap(file =>
        jsxTags(file)
          .filter(({ name, attrs }) => inputTags.has(name) && !noTextTypes.test(attrs))
          .flatMap(({ name, attrs, line }) =>
            [...attrs.matchAll(/(?<=["'`\s])((?:[^\s"'`:]+:)*)(text-(?:xs|sm))(?=["'`\s/!])/g)].map(m => ({ file, line, detail: `<${name}> の ${m[1]}${m[2]}（入力欄の文字は text-base にする）` })),
          ),
      ),
  },
  {
    // サイズの表にない大きさ（text-3xl、text-5xl〜text-9xl）と、太さの表にない太さ（font-thin、font-extralight、font-light、
    // font-extrabold、font-black、太さの任意値）。表にある text-xs（注釈、メタ情報、バッジ、アバターの頭文字）は数えない。
    // text-xs を本文や操作要素に使っていないか（TYPOGRAPHY-007）は、レビューで見る
    id: "TYPOGRAPHY-008",
    check: () =>
      [...utilities()]
        .filter(({ utility }) => /^text-(3xl|[5-9]xl)(\/.*)?$/.test(utility) || /^font-(thin|extralight|light|extrabold|black)$/.test(utility) || arbitraryWeight(utility))
        .map(({ file, line, token }) => ({ file, line, detail: `${token}（サイズと太さの表から選ぶ）` })),
  },
  {
    // 英字の大文字：uppercase のクラスと、style の textTransform と、CSS の text-transform: uppercase
    id: "TYPOGRAPHY-009",
    check: () => [
      ...[...utilities({ bare: true })].filter(({ utility }) => utility === "uppercase").map(({ file, line, token }) => ({ file, line, detail: `${token}（英字の大文字の小見出しを付けない）` })),
      ...jsxStyles(["textTransform", "text-transform"])
        .filter(({ value }) => /uppercase/.test(value))
        .map(({ file, line, name, value }) => ({ file, line, detail: `${name}: ${value}（英字の大文字の小見出しを付けない）` })),
      ...cssDeclarations("text-transform")
        .filter(({ value }) => /uppercase/.test(value))
        .map(({ file, line, value }) => ({ file, line, detail: `text-transform: ${value}（英字の大文字の小見出しを付けない）` })),
    ],
  },
];
