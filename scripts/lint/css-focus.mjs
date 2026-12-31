// CSS で消したフォーカスの輪に、代わりの輪があるかを調べる（INTERACTION-013）。
// ファイルを読まず、規則の配列（{ selector, body, line }）だけを受け取るので、テスト（test/css-focus.test.mjs）から直接呼べる。

// 選択子の文字列を、括弧の外の区切りで分ける。区切りの文字も配列に入れて返す
function splitOutside(text, isSeparator) {
  const parts = [""];
  let depth = 0;
  for (const c of text) {
    if (c === "(" || c === "[") depth++;
    if (c === ")" || c === "]") depth--;
    if (depth === 0 && isSeparator(c)) parts.push(c, "");
    else parts[parts.length - 1] += c;
  }
  return parts;
}

// 「a, b」を1つずつの選択子にする
const selectorList = selector => splitOutside(selector, c => c === ",").filter(p => p !== ",").map(p => p.trim());

// 「.list li > a:hover」を、要素ごとのまとまり（.list、li、a:hover）と、間のつなぎに分ける
function compounds(selector) {
  const parts = splitOutside(selector.replace(/\s*([>+~])\s*(?![^(]*\))/g, "$1").replace(/\s+/g, " "), c => " >+~".includes(c));
  return { items: parts.filter((_, i) => i % 2 === 0), joints: parts.filter((_, i) => i % 2 === 1) };
}

// 「a.item:hover::after」を a、.item、:hover、::after に分ける
const simples = compound => compound.match(/::?[\w-]+(?:\((?:[^()]|\([^()]*\))*\))?|[.#][\w-]+|\[[^\]]*\]|\*|[\w-]+/g) ?? [];

const isFocus = simple => simple === ":focus" || simple === ":focus-visible";
const isPseudoElement = simple => simple.startsWith("::") || simple === ":before" || simple === ":after";
// 中の要素のフォーカスで、外側の箱に当たる選択子
const isOuterFocus = simple => simple === ":focus-within" || /^:has\(.*:focus(-visible|-within)?\b/.test(simple);

const declaration = (body, name) => [...body.matchAll(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, "g"))].at(-1)?.[1].trim();
// 輪が出ない値か。box-shadow の「0 0 0 2px red」の先頭の 0 は位置なので、none だけを見る
const erased = (name, value) => (name === "outline" ? /^(none|0(px)?)(\s|!|$)/ : /^none\b/).test(value);
// 消えない outline か box-shadow を描く規則か
function drawsRing(body) {
  return ["outline", "box-shadow"].some(name => {
    const value = declaration(body, name);
    return value !== undefined && !erased(name, value) && !/\btransparent\b/.test(value);
  });
}

// 規則 ring の選択子の1つが、target（outline を消した選択子）に当たる要素のフォーカスで輪を描くか
function covers(ringSelector, ring, target, erasing) {
  const from = compounds(ringSelector);
  const to = compounds(target);
  const at = from.items.findIndex(item => simples(item).some(isFocus));
  if (at === -1) return false;
  // 祖先の条件が付いた輪は、同じ祖先の要素だけに出る。outline を消した側にも同じ条件があるときだけ数える
  const ancestors = ({ items, joints }, end) => items.slice(0, end).map((item, i) => item + joints[i]).join("");
  if (at > 0 && ancestors(from, at) !== ancestors(to, to.items.length - 1)) return false;

  const focused = simples(from.items[at]);
  const wanted = focused.filter(s => !isFocus(s) && !isPseudoElement(s));
  const have = simples(to.items.at(-1));
  if (wanted.length === 0 || !wanted.every(s => have.includes(s))) return false;

  // 輪を、同じ要素の outline で描くときは、消す規則に負けないこと（後ろに書いてあるか、消す側がフォーカスの条件なし）
  const sameElement = at === from.items.length - 1 && !focused.some(isPseudoElement);
  const outline = declaration(ring.body, "outline");
  if (!sameElement || outline === undefined || erased("outline", outline)) return true;
  return !have.some(isFocus) || ring.line > erasing.line;
}

// outline を消していて、代わりの輪がない規則を返す。次のどれかなら、代わりがあるとみなす。
//   - 同じ規則に、box-shadow の輪がある
//   - 同じファイルの別の規則が、同じ要素か、その疑似要素（::after）か、中の要素に、フォーカスの輪を描く
//   - 同じファイルに、外側の箱が輪を描く規則（:focus-within、:has(:focus-visible)）がある。
//     どの要素の輪かまでは結べないので、そのファイルで輪のない要素が増えても見つけられない（クラスで書いたときと同じ）
//   - :focus:not(:focus-visible) だけで消している。キーボードで移したときの輪は消えない
export function missingFocusRings(rules) {
  const rings = rules.filter(r => drawsRing(r.body)).flatMap(r => selectorList(r.selector).map(selector => ({ selector, rule: r })));
  const outer = rings.some(({ selector }) => compounds(selector).items.some(item => simples(item).some(isOuterFocus)));
  return rules.filter(rule => {
    const outline = declaration(rule.body, "outline");
    if (outline === undefined || !erased("outline", outline)) return false;
    const shadow = declaration(rule.body, "box-shadow");
    if (outer || (shadow !== undefined && !erased("box-shadow", shadow))) return false;
    return selectorList(rule.selector).some(
      target => !target.includes(":not(:focus-visible)") && !rings.some(({ selector, rule: ring }) => covers(selector, ring, target, rule)),
    );
  });
}
