// 操作の決まり（docs/interaction/states.md、docs/interaction/motion.md）。
// 調べるのは、画面を描くコードのすべて（sets.code：部品、ストーリー、見本のページ）と、CSS（sets.css）。
// 1つの要素に付けたクラスの組（要素のまとまり）は、次のように作る。
//   - JSX の開きタグの中の文字列は、そのタグの属性の文字列をまとめて1つの組にする（cn(…) で分けて書いても1つ）
//   - タグの外の文字列（const base = "…" のような変数）は、その文字列だけで1つの組にする。テンプレートの ${…} の中の文字列は、そのテンプレートの組に入れる
// 変数に分けたクラスを、別の変数と組み合わせて要素に付けるときは、組を正しく作れない。
// そのときは、行に lint-ignore を書き、どこで補っているかを理由に書く

import { missingFocusRings } from "./css-focus.mjs";
import { sets, read, jsxTags, strings, splitClass, stripComments, lineAt } from "./shared.mjs";

// ファイルの中の、クラスの組。{ line, tag, tokens }
function groups(path) {
  const tags = jsxTags(path);
  const byTag = new Map();
  const byTemplate = new Map();
  const result = [];
  for (const s of strings(path)) {
    // 文字列を含む、いちばん内側のタグ
    let owner = null;
    for (const tag of tags) if (tag.index < s.index && s.index < tag.end && (!owner || tag.index > owner.index)) owner = tag;
    const tokens = s.value.split(/\s+/).filter(Boolean).map(token => ({ token, line: s.line, ...splitClass(token) }));
    if (!owner) {
      const template = byTemplate.get(s.outer);
      if (template) {
        template.tokens.push(...tokens);
        continue;
      }
      const group = { tag: null, tokens };
      if (s.quote === "`") byTemplate.set(s.index, group);
      result.push(group);
      continue;
    }
    if (!byTag.has(owner)) {
      const group = { tag: owner, tokens: [] };
      byTag.set(owner, group);
      result.push(group);
    }
    byTag.get(owner).tokens.push(...tokens);
  }
  return result;
}

const hasVariant = (t, re) => t.variants.some(v => re.test(v));

// 位置 end を囲む @media の条件をつないだ文字列。なければ空
function mediaAt(text, end) {
  const open = [];
  for (const [, head, brace] of text.slice(0, end).matchAll(/([^{};]*)([{};])/g)) {
    if (brace === "{") open.push(head.trim());
    else if (brace === "}") open.pop();
  }
  return open.filter(head => head.startsWith("@media")).join(" ");
}

// CSS の規則（選択子と宣言）を、行の番号と @media の条件つきで返す
function cssRules(path) {
  const text = stripComments(read(path));
  return [...text.matchAll(/([^{};]+)\{([^{}]*)\}/g)].map(m => ({ selector: m[1].trim(), body: m[2], line: lineAt(text, m.index + m[0].length - m[0].trimStart().length), media: mediaAt(text, m.index) }));
}

// CSS の時間（150ms、0.5s）を ms で返す
const cssTimes = body => [...body.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)].map(m => Number(m[1]) * (m[2] === "s" ? 1000 : 1));

// 動きの長さの上限（docs/interaction/motion.md の「長さは150〜200ms」）
const maxDuration = 200;
// 続けてよい動き（スピナーの回転と、値なしのプログレスの明滅。docs/interaction/motion.md）
const allowedAnimations = new Set(["animate-spin", "animate-pulse", "animate-none"]);

// フォーカスの輪を描くクラス（ring-2、outline-2 など。色やずらし幅のクラスは数えない）
const focusRing = t => hasVariant(t, /^(focus|focus-visible)$/) && /^(ring|outline)(-(\d+|\[[^\]]+\]))?$/.test(t.utility);
// 外側の箱や隣の要素が、中の要素のフォーカスで輪を描くクラス（has-[input:focus-visible]:ring-2、peer-focus-visible:ring-2 など）
const outerRing = t => hasVariant(t, /^(has-focus-visible|focus-within|peer-focus-visible|(group-)?has-\[.*:focus(-visible)?\])$/) && /^(ring|outline)(-(\d+|\[[^\]]+\]))?$/.test(t.utility);

export const rules = [
  {
    // hover で大きくする（scale-*）、動かす（translate-*）、影を付ける（shadow-*）クラス。
    // hover を含む条件（hover:、group-hover:、enabled:hover: など）を見る。影を消す shadow-none は通す
    id: "INTERACTION-010",
    check: () => [
      ...sets.code.flatMap(file =>
        groups(file).flatMap(({ tokens }) =>
          tokens
            .filter(t => hasVariant(t, /(^|-)hover$/) && (/^(scale|translate)(-|$)/.test(t.utility) || (/^shadow(-|$)/.test(t.utility) && t.utility !== "shadow-none")))
            .map(t => ({ file, line: t.line, detail: `${t.token}（hover では、面の色だけを変える）` })),
        ),
      ),
      ...sets.css.flatMap(file =>
        cssRules(file)
          .filter(r => /:hover/.test(r.selector) && /(^|[\s;])(transform|scale|translate|box-shadow)\s*:/.test(r.body))
          .map(r => ({ file, line: r.line, detail: `${r.selector} で大きさ、位置、影を変える（hover では、面の色だけを変える）` })),
      ),
    ],
  },
  {
    // 長い動き：200ms を超える duration-*、delay-*。
    // 目を引く動き：animate-spin、animate-pulse（例外）と animate-none のほかの animate-*、ページを開いたときの animate-in などの入りの動き。
    // 不透明度と位置のほかを動かす transition（transition、transition-all、transition-colors、transition-shadow）。
    // CSS では、200ms を超える transition、animation の時間
    id: "INTERACTION-011",
    check: () => [
      ...sets.code.flatMap(file =>
        groups(file).flatMap(({ tokens }) =>
          tokens.flatMap(t => {
            const ms = t.utility.match(/^(duration|delay)-(\d+|\[(\d*\.?\d+)(ms|s)\])$/);
            if (ms) {
              const value = ms[3] ? Number(ms[3]) * (ms[4] === "s" ? 1000 : 1) : Number(ms[2]);
              return value > maxDuration ? [{ file, line: t.line, detail: `${t.token}（長さは150〜200msにする）` }] : [];
            }
            if (/^animate-/.test(t.utility) && !allowedAnimations.has(t.utility)) return [{ file, line: t.line, detail: `${t.token}（目を引く動きを付けない）` }];
            if (/^(fade|slide|zoom|spin)-(in|out)(-|$)/.test(t.utility)) return [{ file, line: t.line, detail: `${t.token}（開いたときの入りの動きを付けない）` }];
            if (/^transition(-(all|colors|shadow))?$/.test(t.utility)) return [{ file, line: t.line, detail: `${t.token}（動かすのは、不透明度と位置だけにする：transition-opacity、transition-transform）` }];
            return [];
          }),
        ),
      ),
      ...sets.css.flatMap(file =>
        cssRules(file).flatMap(r =>
          [...r.body.matchAll(/(?:^|;)\s*((?:transition|animation)(?:-duration|-delay)?)\s*:([^;]*)/g)]
            .filter(m => cssTimes(m[2]).some(v => v > maxDuration))
            .map(m => ({ file, line: r.line, detail: `${r.selector} の ${m[1]}:${m[2].trim()}（長さは150〜200msにする）` })),
        ),
      ),
    ],
  },
  {
    // 動きを減らす設定：transition-*、animate-* を付けた要素に、motion-reduce:transition-none、motion-reduce:animate-none がないもの。
    // motion-safe: の条件で付けた動きは、もともと設定を守るので通す。
    // CSS では、transition、animation を書いたファイルに、prefers-reduced-motion の @media がないもの
    id: "INTERACTION-012",
    check: () => [
      ...sets.code.flatMap(file =>
        groups(file).flatMap(({ tokens }) => {
          const stops = kind => tokens.some(t => hasVariant(t, /^motion-reduce$/) && t.utility === `${kind}-none`);
          return tokens
            .filter(t => !hasVariant(t, /^motion-(safe|reduce)$/))
            .flatMap(t => {
              const kind = /^transition(-|$)/.test(t.utility) && t.utility !== "transition-none" ? "transition" : /^animate-/.test(t.utility) && t.utility !== "animate-none" ? "animate" : null;
              if (!kind || stops(kind)) return [];
              return [{ file, line: t.line, detail: `${t.token} に motion-reduce:${kind}-none がない（動きを減らす設定では止める）` }];
            });
        }),
      ),
      ...sets.css.flatMap(file => {
        const text = stripComments(read(file));
        if (/prefers-reduced-motion/.test(text)) return [];
        return cssRules(file)
          .filter(r => /(?:^|;)\s*(transition|animation)(-name|-duration)?\s*:/.test(r.body))
          .map(r => ({ file, line: r.line, detail: `${r.selector} の動きに、prefers-reduced-motion の @media がない（動きを減らす設定では止める）` }));
      }),
    ],
  },
  {
    // フォーカスの表示を消すクラス（outline-none、outline-hidden、outline-0。focus:、focus-visible: の条件つきも）を付けた要素に、
    // 代わりの輪（focus-visible:ring-2 など）がないもの。次の要素は、決まりの書き方どおりなので通す。
    //   - tabIndex={-1} の要素。Tabキーでは止まらず、プログラムで移したときだけフォーカスを受けるので、輪は描かない
    //     （docs/components/form-steps.md、docs/components/skip-link.md）
    //   - 外側の箱か隣の要素が、代わりに輪を描く要素。同じファイルに has-[input:focus-visible]:ring-2、peer-focus-visible:ring-2 のような
    //     クラスがあれば、そのファイルの中の要素は通す（入力欄の箱、チェックボックス、セグメンテッドコントロールなど）。
    //     どの要素の輪かまでは結べないので、そのファイルで輪のない要素が増えても見つけられない
    // CSS では、outline: none、outline: 0 を書いた規則に、代わりの輪がないもの（何を代わりとみなすかは css-focus.mjs に書く）
    id: "INTERACTION-013",
    check: () => [
      ...sets.code.flatMap(file => {
        const all = groups(file);
        if (all.some(g => g.tokens.some(outerRing))) return [];
        return all.flatMap(({ tag, tokens }) => {
          if (tokens.some(focusRing)) return [];
          if (tag && /(?:^|\s)tabIndex=\{-1\}/.test(tag.attrs)) return [];
          return tokens
            .filter(t => /^outline-(none|hidden|0)$/.test(t.utility) && t.variants.every(v => /^(focus|focus-visible)$/.test(v)))
            .map(t => ({ file, line: t.line, detail: `${t.token} に、代わりの輪がない（focus-visible:ring-2 focus-visible:ring-ring を付ける）` }));
        });
      }),
      ...sets.css.flatMap(file =>
        missingFocusRings(cssRules(file)).map(r => ({ file, line: r.line, detail: `${r.selector} の outline を消して、代わりの輪がない` })),
      ),
    ],
  },
];
