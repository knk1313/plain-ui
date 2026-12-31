import { missingFocusRings } from "../scripts/lint/css-focus.mjs";

// 「選択子 { 宣言 }」を並べた文字列を、リントが渡すのと同じ規則の配列にする
const rules = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m, i) => ({ selector: m[1].trim(), body: m[2], line: i + 1 }));
const missing = css => missingFocusRings(rules(css)).map(r => r.selector);

describe("CSS で消したフォーカスの輪", () => {
  test.each([
    ["同じ規則の box-shadow", ".a:focus-visible { outline: none; box-shadow: 0 0 0 2px red }"],
    ["同じ要素の、別の規則の box-shadow", ".a:hover, .a:focus-visible { outline: none } .a:focus-visible { box-shadow: inset 0 0 0 2px red }"],
    ["フォーカスのときだけの outline", ".a { outline: none } .a:focus-visible { outline: 2px solid red }"],
    ["疑似要素の outline", ".list li > a:focus-visible { outline: none } .list li > a:focus-visible::after { outline: 2px solid red }"],
    ["中の要素の outline", ".map .pin:has(.name):focus-visible { outline: none } .pin:focus-visible .name { outline: 2px solid red }"],
    ["外側の箱の :has()", ".filter input:focus-visible { outline: none } .filter label:has(:focus-visible) { outline: 2px solid red }"],
    ["外側の箱の :focus-within", ".box input { outline: 0 } .box:focus-within { box-shadow: 0 0 0 2px red }"],
    ["名前が箱の一部の要素と、箱の :focus-within", ".search__input { outline: none } .search:focus-within { box-shadow: 0 0 0 1px red }"],
    ["すべての要素の輪", ":focus { outline: none } :focus-visible { outline: 2px solid red }"],
    [":is() の中のフォーカス", ".a { outline: none } .a:is(:hover, :focus-visible) { outline: 2px solid red }"],
    ["マウスで押したときだけ消す", ".a:focus:not(:focus-visible) { outline: none }"],
    ["0 で始まる太さの outline", ".a { outline: 0.5px solid red }"],
    ["outline を消していない", ".a { color: red }"],
  ])("代わりがあれば通す：%s", (_, css) => {
    expect(missing(css)).toEqual([]);
  });

  test.each([
    ["何もない", ".a:focus-visible { outline: none }", ".a:focus-visible"],
    ["ほかの要素の輪しかない", ".a { outline: none } .b:focus-visible { outline: 2px solid red }", ".a"],
    ["名前の頭だけが同じ要素の輪", ".a { outline: none } .a-b:focus-visible::after { outline: 2px solid red }", ".a"],
    ["hover の輪しかない", ".a { outline: none } .a:hover { box-shadow: 0 0 0 2px red }", ".a"],
    ["疑似要素の輪も消している", ".a:focus-visible { outline: none } .a:focus-visible::after { box-shadow: none }", ".a:focus-visible"],
    ["位置だけを決めている", ".a { outline: none } .a:focus-visible::after { outline-offset: 2px }", ".a"],
    ["一部の祖先の中だけの輪", ".a { outline: none } .today .a:focus-visible::after { outline: 2px solid red }", ".a"],
    ["後ろの規則が消している", ".a:focus-visible { outline: 2px solid red } .a:focus-visible { outline: none }", ".a:focus-visible"],
    ["詳細度で負ける輪", ".nav a:focus-visible { outline: none } a:focus-visible { outline: 2px solid red }", ".nav a:focus-visible"],
    ["詳細度で負ける、すべての要素の輪", "button:focus { outline: none } :focus-visible { outline: 2px solid red }", "button:focus"],
    ["!important で消している", ".a { outline: none !important } .a:focus-visible { outline: 2px solid red }", ".a"],
    ["関係のない箱の :focus-within", ".x { outline: none } .card:focus-within { box-shadow: 0 1px 2px #000 }", ".x"],
    ["並べた選択子の片方だけに輪がある", ".a, .b { outline: none } .a:focus-visible { outline: 2px solid red }", ".a, .b"],
  ])("代わりがなければ落とす：%s", (_, css, selector) => {
    expect(missing(css)).toEqual([selector]);
  });

  it("@media の中だけの輪は、同じ条件で消したときだけ、代わりとみなす", () => {
    const erase = { selector: ".a", body: "outline: none", line: 1 };
    const ring = { selector: ".a:focus-visible", body: "outline: 2px solid red", line: 2, media: "@media print" };
    expect(missingFocusRings([erase, ring])).toEqual([erase]);
    expect(missingFocusRings([{ ...erase, media: "@media print" }, ring])).toEqual([]);
  });
});
