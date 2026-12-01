// 重なり、影、スクロール、画面の高さの決まり（docs/layout/）。
// 部品、ストーリー、見本のページのクラス（sets.code）を調べる。ストーリーと見本のページも、使う側の画面と同じ決まりを守る。
// CSS（sets.css）は、クラスと同じ意味のプロパティ（z-index、overflow-x: hidden、100vh など）を調べる。
// テストは、わざと決まりから外れた形を描いて確かめることがあるので、どの組にも入れていない（shared.mjs）。

import { classes, jsxTags, lineAt, read, sets, splitClass, stripComments, strings } from "./shared.mjs";

function byClass(files, test) {
  return () =>
    files.flatMap(file =>
      classes(file).flatMap(({ token, line }) => {
        const detail = test(splitClass(token), token);
        return detail ? [{ file, line, detail }] : [];
      }),
    );
}

function byText(files, re, detail) {
  return () =>
    files.flatMap(file => {
      const text = stripComments(read(file));
      return [...text.matchAll(re)].map(m => ({ file, line: lineAt(text, m.index), detail: detail(m) }));
    });
}

const each = list => list.flatMap(f => f());

// 重なり順のクラス（z-10、-z-10、z-[9999]、z-(--layer)）
const zClass = /^z-(?:\d+|auto|\[[^\]]+\]|\([^)]+\))$/;
// 重なり順の表（docs/layout/surface.md）にある値。z-auto は重なり順を決めない（既定に戻す）ので入れる
const zAllowed = new Set(["z-10", "z-50", "z-auto"]);

export const rules = [
  {
    // 表にない重なり順のクラス（z-20、z-[9999]、-z-10 など）と、CSS とコードの z-index の指定。
    // 表の z-10 と z-50 を、表のとおりの要素（固定のヘッダー、本文へ移動のリンク）に付けているかは、意味で決まるので見ない
    id: "LAYOUT-008",
    check: () =>
      each([
        byClass(sets.code, ({ utility, negative }) => zClass.test(utility) && (negative || !zAllowed.has(utility)) && `${negative ? "-" : ""}${utility} は重なり順の表にない。z-10 か z-50 から選ぶ`),
        byText(sets.css, /\bz-index\s*:/g, () => "z-index を CSS で決めている。重なり順の表のクラスを使う"),
        byText(sets.code, /\bzIndex\s*:/g, () => "zIndex を style で決めている。重なり順の表のクラスを使う"),
      ]),
  },
  {
    // 最前面の層に出す要素（<dialog> と popover 属性を持つ要素）の開きタグの属性に、重なり順のクラスがあるもの。
    // 部品の中で別の定数に置いたクラスまでは追わない（タグに直に書いたものだけを見る）
    id: "LAYOUT-032",
    check: () =>
      sets.code.flatMap(file =>
        jsxTags(file)
          .filter(({ name, attrs }) => name === "dialog" || /(?:^|\s)popover(?=[\s=/]|$)/.test(attrs))
          .flatMap(({ name, attrs, line }) =>
            attrs
              .split(/[\s"'`{}()]+/)
              .filter(token => zClass.test(splitClass(token).utility))
              .map(token => ({ file, line, detail: `<${name}> は最前面の層に出るので、${token} は効かない。消す` })),
          ),
      ),
  },
  {
    // 暗幕（::backdrop）の背景を、overlay 以外の色で塗ったもの（backdrop:bg-black/50）。
    // 自作の暗幕（fixed inset-0 の要素）を半透明の色で塗ったもの（fixed inset-0 bg-black/50）も探す
    id: "LAYOUT-009",
    check: () =>
      each([
        byClass(sets.code, ({ variants, utility }) => variants.includes("backdrop") && /^bg-(?!overlay(?:\/|$))/.test(utility) && `backdrop:${utility} は暗幕の色。backdrop:bg-overlay/50 を使う`),
        () =>
          sets.code.flatMap(file =>
            strings(file).flatMap(({ value, line }) => {
              const tokens = value.split(/\s+/).map(t => splitClass(t).utility);
              if (!tokens.includes("fixed") || !tokens.includes("inset-0")) return [];
              return tokens.filter(t => /^bg-(?!overlay\/)[^/\s]+\/\S+$/.test(t)).map(t => ({ file, line, detail: `${t} は暗幕の色。bg-overlay/50 を使う` }));
            }),
          ),
        byText(sets.css, /::backdrop\s*\{[^}]*\bbackground(?:-color)?\s*:(?![^;}]*overlay)[^;}]*/g, () => "::backdrop の背景が overlay ではない。overlay のトークンを使う"),
      ]),
  },
  {
    // 横のはみ出しを隠すクラス（overflow-x-hidden）と、CSS の overflow-x: hidden。
    // overflow-hidden（角丸で切る、帯の中を切る）と overflow-x-clip（1行の文言を省略記号で切る）は、はみ出しを隠して済ませるものではないので見ない
    id: "LAYOUT-011",
    check: () =>
      each([
        byClass(sets.code, ({ utility }) => utility === "overflow-x-hidden" && "overflow-x-hidden で横のはみ出しを隠している。はみ出しの原因を直す"),
        byText(sets.css, /\boverflow-x\s*:\s*hidden\b/g, () => "overflow-x: hidden で横のはみ出しを隠している。はみ出しの原因を直す"),
      ]),
  },
  {
    // shadow-md（メニュー、ポップオーバー）と shadow-lg（ダイアログ）より強い影（shadow-xl、shadow-2xl、drop-shadow-xl など）
    id: "LAYOUT-021",
    check: byClass(sets.code, ({ utility }) => /^(?:drop-)?shadow-(?:xl|2xl)$/.test(utility) && `${utility} は強い影。メニューは shadow-md、ダイアログは shadow-lg にする`),
  },
  {
    // h-screen、min-h-screen、max-h-screen と、100vh を使う任意の値（h-[100vh]、calc(100vh-…)）と CSS
    id: "LAYOUT-027",
    check: () =>
      each([
        byClass(sets.code, ({ utility }) => (/^(?:min-|max-)?h-screen$/.test(utility) || /^(?:min-|max-)?h-\[.*\b100vh\b.*\]$/.test(utility)) && `${utility} は 100vh。h-dvh か min-h-dvh を使う`),
        byText(sets.css, /\b100vh\b/g, () => "100vh を使っている。100dvh を使う"),
      ]),
  },
];
