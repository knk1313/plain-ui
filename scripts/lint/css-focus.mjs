// CSS で消したフォーカスの輪に、代わりの輪があるかを調べる（INTERACTION-013）。
// ファイルを読まず、規則の配列（{ selector, body, line, media }）だけを受け取るので、テスト（test/css-focus.test.mjs）から直接呼べる。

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

const isFocus = simple => /^:focus(-visible)?$/.test(simple) || /^:(is|where)\(.*:focus(-visible)?\b(?!-within).*\)$/.test(simple);
const isPseudoElement = simple => simple.startsWith("::") || simple === ":before" || simple === ":after";
// 中の要素のフォーカスで、外側の箱に当たる選択子
const isOuterFocus = simple => simple === ":focus-within" || /^:has\(.*:focus(-visible|-within)?\b/.test(simple);
// 要素を選ぶ条件だけを残す（フォーカスの条件、疑似要素、* を除く）
const conditions = compound => simples(compound).filter(s => !isFocus(s) && !isOuterFocus(s) && !isPseudoElement(s) && s !== "*");
const includesAll = (compound, wanted) => wanted.every(s => simples(compound).includes(s));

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

// 詳細度（[id、クラスと属性と疑似クラス、要素と疑似要素]）
function specificity(selector) {
  const total = [0, 0, 0];
  for (const s of compounds(selector).items.flatMap(simples)) {
    const args = s.match(/^:(is|not|has)\((.*)\)$/)?.[2];
    if (s === "*" || s.startsWith(":where(")) continue;
    if (args !== undefined) selectorList(args).map(specificity).sort(compare).at(-1).forEach((n, i) => (total[i] += n));
    else if (s.startsWith("#")) total[0]++;
    else if (/^[.[]/.test(s) || (s.startsWith(":") && !isPseudoElement(s))) total[1]++;
    else total[2]++;
  }
  return total;
}
const compare = (a, b) => a.map((n, i) => n - b[i]).find(d => d !== 0) ?? 0;

// 同じ要素の outline で、輪を描く規則が、消す規則に勝つか（!important、詳細度、書いた順）
function wins(ringSelector, ring, target, erasing) {
  const important = r => Number(/!\s*important/.test(declaration(r.body, "outline")));
  return (important(ring) - important(erasing) || compare(specificity(ringSelector), specificity(target)) || ring.line - erasing.line) > 0;
}

// i 番目より前の要素（祖先と兄弟）の条件を、1つの文字列にする
const before = ({ items, joints }, i) => items.slice(0, i).map((item, n) => item + joints[n]).join("");

// 規則 ring の選択子の1つが、target（outline を消した選択子）に当たる要素のフォーカスで輪を描くか
function covers(ringSelector, ring, target, erasing) {
  // 印刷やハイコントラストのときだけの輪は、同じ条件で消したときだけ数える
  if (ring.media && ring.media !== erasing.media) return false;
  const from = compounds(ringSelector);
  const to = compounds(target);
  const last = to.items.length - 1;

  // 外側の箱が描く輪：箱が、消した側の祖先か、同じ祖先の中にあるか、名前が箱の一部（.search と .search__input）のとき
  const outer = from.items.findIndex(item => simples(item).some(isOuterFocus));
  if (outer !== -1) {
    const box = conditions(from.items[outer]);
    if (box.length > 0 && to.items.slice(0, last).some(item => includesAll(item, box))) return true;
    if (outer > 0 && before(to, last).startsWith(before(from, outer))) return true;
    return box.some(s => s.startsWith(".") && simples(to.items[last]).some(t => t.startsWith(`${s}__`)));
  }

  const at = from.items.findIndex(item => simples(item).some(isFocus));
  if (at === -1) return false;
  // 祖先の条件が付いた輪は、同じ祖先の要素だけに出る。outline を消した側にも同じ条件があるときだけ数える
  if (at > 0 && before(from, at) !== before(to, last)) return false;
  if (!includesAll(to.items[last], conditions(from.items[at]))) return false;

  const sameElement = at === from.items.length - 1 && !simples(from.items[at]).some(isPseudoElement);
  const outline = declaration(ring.body, "outline");
  const shadow = declaration(ring.body, "box-shadow");
  if (!sameElement || (shadow !== undefined && !erased("box-shadow", shadow))) return true;
  return outline !== undefined && wins(ringSelector, ring, target, erasing);
}

// outline を消していて、代わりの輪がない規則を返す。次のどれかなら、代わりがあるとみなす。
//   - 同じ規則に、box-shadow の輪がある
//   - 同じファイルの別の規則が、同じ要素か、その疑似要素（::after）か、中の要素か、外側の箱に、フォーカスの輪を描く
//   - :focus:not(:focus-visible) だけで消している。キーボードで移したときの輪は消えない
// 選択子だけを読むので、HTML を見ないと外側の箱だと分からない組は落とす。そのときは lint-ignore を書く
export function missingFocusRings(rules) {
  const rings = rules.filter(r => drawsRing(r.body)).flatMap(r => selectorList(r.selector).map(selector => ({ selector, rule: r })));
  return rules.filter(rule => {
    const outline = declaration(rule.body, "outline");
    if (outline === undefined || !erased("outline", outline)) return false;
    const shadow = declaration(rule.body, "box-shadow");
    if (shadow !== undefined && !erased("box-shadow", shadow)) return false;
    return selectorList(rule.selector).some(
      target => !target.includes(":not(:focus-visible)") && !rings.some(({ selector, rule: ring }) => covers(selector, ring, target, rule)),
    );
  });
}
