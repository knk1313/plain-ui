// マークアップの決まり（docs/a11y.md、docs/components/、docs/form/unsaved-changes.md、docs/chart/axis.md）。
// JSX の開きタグの名前と属性を読んで調べる。構文木は作らないので、属性の値が式のときは、値が文字で決まる形だけを見る。
// 調べるファイルは、ことわりのない限り、部品、ストーリー、見本のページのすべて（sets.code）。
// ストーリーも部品の使い方の見本なので、使う側と同じ決まりを守る

import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { classes, consumer, jsxAttrs, jsxChildrenText, jsxLiteral, jsxTags, lineAt, read, root, sets, splitClass, strings, stripComments } from "./shared.mjs";

// 属性の値が文字か文字だけの式なら、その文字にする（"number"、{"number"}、{1}）
const literal = jsxLiteral;
// 属性の値が式なら、{ } の中の式を返す
const expression = value => (typeof value === "string" && value.startsWith("{") ? value.slice(1, -1).trim() : null);

// 小文字で始まる名前は HTML と SVG の要素、大文字で始まる名前は部品
const isIntrinsic = name => /^[a-z]/.test(name);

// 開きタグをすべて回し、fn が返した説明を、決まりから外れた所にする
const eachTag = (files, fn) =>
  files.flatMap(file =>
    jsxTags(file).flatMap(tag => {
      const detail = fn(tag, jsxAttrs(tag.attrs), file);
      return detail ? [{ file, line: tag.line, detail }] : [];
    }),
  );

// 式の中の、関数の本体を返す（e => e.preventDefault() の右側、function () { … } の中）。同じファイルの名前の付いた関数も引く
function handlerBody(text, expr) {
  if (/=>|function\b/.test(expr)) return expr;
  const name = expr.match(/^[A-Za-z_$][\w$]*$/)?.[0];
  if (!name) return null;
  // 名前の $ を、正規表現の記号と読まないように逃がす
  const esc = name.replace(/\$/g, "\\$");
  // const handlePaste: React.ClipboardEventHandler = e => { … } のように、型を付けた形も見る
  const head = new RegExp(`(?:function\\s+${esc}\\s*\\(|(?:const|let|var)\\s+${esc}\\b[^=;]*=(?![=>]))`).exec(text);
  if (!head) return null;
  let open;
  if (head[0].startsWith("function")) {
    // 引数の ( ) を数えて閉じた後の {
    let depth = 1;
    let i = head.index + head[0].length;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
    }
    open = text.indexOf("{", i);
  } else {
    // => の後ろ。{ がなければ、式の本体（その行の終わりまで）を返す
    const arrow = text.indexOf("=>", head.index + head[0].length);
    if (arrow < 0) return null;
    let k = arrow + 2;
    while (/\s/.test(text[k] ?? "")) k++;
    if (text[k] !== "{") {
      const end = text.indexOf("\n", k);
      return text.slice(head.index, end < 0 ? text.length : end);
    }
    open = k;
  }
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(head.index, i + 1);
  }
  return null;
}

// 見本のページと Storybook の HTML（viewport の設定を書く所）。テストの fixture は入れない。使う側では、調べるフォルダの中の HTML
const htmlFiles = consumer
  ? sets.html
  : [
      ...readdirSync(join(root, "playground"), { withFileTypes: true })
        .filter(e => e.isDirectory())
        .map(e => join(root, "playground", e.name, "index.html")),
      ...(existsSync(join(root, ".storybook")) ? readdirSync(join(root, ".storybook")).filter(n => n.endsWith(".html")).map(n => join(root, ".storybook", n)) : []),
    ].filter(existsSync);

// グラフの部品のファイル（components/chart/ と components/<名前>-chart/）
const chartFiles = sets.components.filter(p => /\/components\/(chart|[\w-]+-chart)\//.test(p));

// 項目の軸の名前を回す書き方：rotate の変形、rotate の属性、縦書き
const rotates = value => typeof value === "string" && /rotate\s*\(|\brotate[XYZ]?\s*:|writing-?mode|writingMode|vertical-(?:rl|lr)/i.test(value);
const rotateClass = value =>
  typeof value === "string" &&
  value.split(/[\s"'`]+/).some(token => {
    const { utility } = splitClass(token);
    return /^rotate-(?!0$)|^\[writing-mode:vertical/.test(utility);
  });


// ファイルが plain-ui の部品として読み込んだ名前（as で付け替えた名前を含む）。
// 使う側では @knk1313/plain-ui/components から、plain-ui の中では components/ の下（components/index.js を含む）から読み込んだもの
const componentsDir = join(root, "components");
function plainUiImports(file) {
  const names = new Set();
  const text = stripComments(read(file));
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const spec = m[2];
    const fromPlainUi = spec === "@knk1313/plain-ui/components" || (!consumer && spec.startsWith(".") && resolve(dirname(file), spec).startsWith(componentsDir + sep));
    if (!fromPlainUi) continue;
    for (const item of m[1].split(",")) {
      const local = item.replace(/^\s*type\s+/, "").split(/\s+as\s+/).pop().trim();
      if (/^[A-Z]/.test(local) && !/Icon$/.test(local)) names.add(local);
    }
  }
  return names;
}

// 部品の見た目を変えるクラスか（ユーティリティの部分で見る。hover: などの前置きは外してある）
function overridesLook(utility) {
  if (/^text-(?:left|right|center|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/.test(utility)) return false;
  // 枠線と輪と区切り線の太さと向き（border-b、ring-2）、線の太さ（stroke-2）、アウトラインを消すもの（outline-none）は、色ではない
  if (/^(?:border|ring|divide)(?:-[xytrblse])?(?:-\d+)?$/.test(utility) || /^ring-inset$/.test(utility) || /^stroke-\d+$/.test(utility) || /^outline-(?:none|hidden)$/.test(utility)) return false;
  return (
    /^(?:text|bg|border|ring|outline|fill|stroke|divide|from|via|to|decoration|placeholder|caret|accent|shadow)-/.test(utility) ||
    /^(?:rounded|shadow)$/.test(utility) ||
    /^rounded-/.test(utility) ||
    /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(utility) ||
    /^opacity-/.test(utility)
  );
}

export const rules = [
  {
    // アイコンだけのボタンに、読み上げの名前（aria-label か aria-labelledby）がある。
    // アイコンだけのボタンは、次の2つの形で見つける。
    //   a. Button と LinkButton の size が "icon" か "icon-sm"（docs/components.md：アイコンだけのボタンは size="icon"）
    //   b. button、Button、LinkButton、a の中身が、アイコン（〜Icon か svg）の要素だけで、文字も式もない
    // 名前のないボタンでも、{...props} を広げているものは、名前が呼ぶ側から渡るので除く。
    // 中に、見えない文字（sr-only）で名前を書いたものも、読み上げの名前があるので除く
    id: "A11Y-007",
    check: () =>
      eachTag(sets.code, (tag, attrs, file) => {
        if (!["button", "Button", "LinkButton"].includes(tag.name)) return null;
        if (attrs.has("aria-label") || attrs.has("aria-labelledby")) return null;
        if (/\{\s*\.\.\./.test(tag.attrs)) return null;
        const size = literal(attrs.get("size"));
        const byAttr = tag.name !== "button" && (size === "icon" || size === "icon-sm");
        const text = read(file);
        const close = text.indexOf(`</${tag.name}>`, tag.end);
        const inner = close < 0 || text[tag.end - 1] === "/" ? "" : stripComments(text).slice(tag.end + 1, close);
        if (/sr-only/.test(inner)) return null;
        const byContent = inner.trim() !== "" && /^(?:\s*(?:<[A-Z]\w*Icon\b[^<>]*\/>|<svg\b[\s\S]*?<\/svg>))+\s*$/.test(inner);
        if (!byAttr && !byContent) return null;
        const hasText = byAttr && (jsxChildrenText(file, tag) ?? "") !== "";
        return hasText ? null : `<${tag.name}${size ? ` size="${size}"` : ""}>：アイコンだけのボタンに、aria-label で名前を付ける`;
      }),
  },
  {
    // tabIndex={2}、tabIndex="1"、cond ? 1 : -1 の正の数。要素の .tabIndex = 1 と setAttribute("tabindex", "1") も見る
    id: "A11Y-004",
    check: () => {
      const positive = n => n !== undefined && /^\d+$/.test(n) && Number(n) > 0;
      const fromTags = eachTag(sets.code, (tag, attrs) => {
        const raw = attrs.get("tabIndex") ?? attrs.get("tabindex");
        const value = literal(raw) ?? expression(raw);
        if (typeof value !== "string") return null;
        const ternary = value.match(/\?\s*(-?\d+)\s*:\s*(-?\d+)\s*$/);
        const values = ternary ? [ternary[1], ternary[2]] : [value.trim()];
        return values.some(positive) ? `<${tag.name} tabIndex={${value}}>：正の tabIndex で移動の順を変えない` : null;
      });
      const fromCode = sets.code.flatMap(file => {
        const text = stripComments(read(file));
        return [...text.matchAll(/\.tabIndex\s*=\s*([1-9]\d*)\b|setAttribute\(\s*["']tabindex["']\s*,\s*["']?([1-9]\d*)/g)].map(m => ({
          file,
          line: lineAt(text, m.index),
          detail: `${m[0]}：正の tabIndex で移動の順を変えない`,
        }));
      });
      return [...fromTags, ...fromCode];
    },
  },
  {
    // onPaste と addEventListener("paste") の処理が、preventDefault() で貼り付けを止め、貼り付けた文字（clipboardData）を読まないもの。
    // TokenInput のように、貼り付けた文字を読んで自分で入れる処理は、貼り付けを禁止していないので除く
    id: "A11Y-012",
    check: () =>
      sets.code.flatMap(file => {
        const text = stripComments(read(file));
        const blocks = body => body && /preventDefault\s*\(|return\s+false\b/.test(body) && !/clipboardData|getData\s*\(/.test(body);
        const found = eachTag([file], (tag, attrs) => {
          const value = expression(attrs.get("onPaste"));
          return typeof value === "string" && blocks(handlerBody(text, value)) ? `<${tag.name} onPaste={${value}}>：貼り付けを禁止しない` : null;
        });
        for (const m of text.matchAll(/addEventListener\(\s*["']paste["']\s*,\s*([^,)]+(?:\([^)]*\)\s*=>[^)]*\))?)/g)) {
          const expr = m[1].trim();
          if (blocks(handlerBody(text, expr))) found.push({ file, line: lineAt(text, m.index), detail: `addEventListener("paste", …)：貼り付けを禁止しない` });
        }
        return found;
      }),
  },
  {
    // viewport の設定の user-scalable=no（0）と maximum-scale=1 以下。HTML（見本のページと Storybook）と、コードの文字列を見る
    id: "A11Y-014",
    check: () => {
      const bad = /user-scalable\s*=\s*(?:no|0)\b|maximum-scale\s*=\s*(?:0*\.\d+|0*1(?:\.0*)?)(?![\d.])/i;
      const fromHtml = htmlFiles.flatMap(file =>
        read(file)
          .split("\n")
          .flatMap((line, i) => (/name=["']viewport["']/i.test(line) && bad.test(line) ? [{ file, line: i + 1, detail: `${line.match(bad)[0]}：拡大を禁止しない` }] : [])),
      );
      const fromCode = sets.code.flatMap(file => strings(file).flatMap(({ value, line }) => (bad.test(value) ? [{ file, line, detail: `${value.match(bad)[0]}：拡大を禁止しない` }] : [])));
      return [...fromHtml, ...fromCode];
    },
  },
  {
    // ボタンの役割を持たない要素（div、span と、それに近い入れ物）に onClick を付けたもの。button と a 以外の要素に role="button" を付けたもの。
    // 次の onClick は、ボタンの代わりではないので除く：
    // - role の付いた要素（listbox の option など）：WAI-ARIA のパターンどおり、キーボードの操作を入れ物の側で作っている
    // - 押された要素を event.target で調べる処理：中のリンクの押下を、入れ物でまとめて受けている（Drawer の中の nav など）
    id: "COMPONENTS-002",
    check: () => {
      const containers = new Set(["div", "span", "p", "li", "section", "article", "td", "th", "tr", "img"]);
      return eachTag(sets.code, (tag, attrs) => {
        if (!isIntrinsic(tag.name)) return null;
        const role = literal(attrs.get("role"));
        const onClick = attrs.get("onClick");
        if (containers.has(tag.name) && onClick !== undefined && (!attrs.has("role") || role === "button") && !/\.target\b/.test(String(onClick)))
          return `<${tag.name} onClick>：div をボタンにしない。Button を使う`;
        if (literal(attrs.get("role")) === "button" && tag.name !== "button") return `<${tag.name} role="button">：div をボタンにしない。Button を使う`;
        return null;
      });
    },
  },
  {
    // plain-ui の部品の className に、部品の見た目を変えるクラスを渡したもの（#24 の SortableHeader が Button の文字色を上書きした形）。
    // 部品は、ファイルの import で決める：使う側では @knk1313/plain-ui/components から、plain-ui の中では components/ の下から読み込んだ名前。
    // 同じ名前の自作の部品や、アイコン（〜Icon）は見ない。className は外側の配置（余白、幅、高さ、表示の出し分け、揃え）に使う。
    // 見た目のクラスは、色（文字、面、枠線、輪、塗り、線、影）、角の丸み、文字の大きさと太さ、不透明度。
    // 余白（p-*、m-*）は、部品の外との間隔として渡すことがあるので見ない（段階の外の値は SPACING-001 が見る）
    id: "COMPONENTS-130",
    check: () =>
      sets.code.flatMap(file => {
        const parts = plainUiImports(file);
        if (parts.size === 0) return [];
        return eachTag([file], (tag, attrs) => {
          if (!parts.has(tag.name)) return null;
          const value = attrs.get("className");
          if (value === undefined) return null;
          const texts = String(value).startsWith("{") ? [...String(value).matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)].map(m => (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, " ")) : [String(value)];
          const bad = texts.flatMap(t => t.split(/\s+/)).filter(token => token && overridesLook(splitClass(token).utility));
          return bad.length ? `<${tag.name} className="${bad.join(" ")}">：部品の見た目を className で上書きしない。variant と size で選ぶ` : null;
        });
      }),
  },
  {
    // 1行おきに背景の色を変えるクラス（odd:bg-*、even:bg-*、[&:nth-child(even)]:bg-* など）と、CSS の :nth-child(odd/even/2n) の背景。
    // クラスの文字列からは表の行かを見分けられないので、1行おきの背景の色はすべて見る
    id: "COMPONENTS-018",
    check: () => {
      const striped = v => /^(?:odd|even|nth-|\*:odd|\*:even)|nth-(?:child|of-type)\((?:odd|even|2n)/.test(v);
      const fromClasses = sets.code.flatMap(file =>
        classes(file).flatMap(({ token, line }) => {
          const { variants, utility } = splitClass(token);
          return /^bg-/.test(utility) && variants.some(striped) ? [{ file, line, detail: `${token}：表に縞模様を付けない。行の区切りは border-b の線で示す` }] : [];
        }),
      );
      const fromCss = sets.css.flatMap(file => {
        const text = read(file);
        return [...text.matchAll(/([^{}]*:nth-(?:child|of-type)\(\s*(?:odd|even|2n[^)]*)\)[^{}]*)\{([^}]*)\}/g)]
          .filter(m => /background/.test(m[2]))
          .map(m => ({ file, line: lineAt(text, m.index + m[0].indexOf(":nth-")), detail: `${m[1].trim()}：表に縞模様を付けない` }));
      });
      // 行の番号の偶奇で bg-* を切り替える式（i % 2 === 0 ? "bg-muted" : ""）。同じ行に % 2 と bg-* の文字列があるもの
      const fromParity = sets.code.flatMap(file =>
        stripComments(read(file))
          .split("\n")
          .flatMap((text, i) => (/%\s*2\b.*["'`][^"'`]*(?<![\w-])bg-/.test(text) ? [{ file, line: i + 1, detail: `${text.trim()}：表に縞模様を付けない` }] : [])),
      );
      return [...fromClasses, ...fromCss, ...fromParity];
    },
  },
  {
    // <dialog> でない HTML の要素に、role="dialog" か role="alertdialog" を付けたもの。
    // popover の属性を持つ要素は除く：Popover API で開く、モーダルでない小さな面で、docs/components/popover.md が role="dialog" を付けると決めている
    id: "COMPONENTS-020",
    check: () =>
      eachTag(sets.code, (tag, attrs) => {
        const role = literal(attrs.get("role"));
        if (!isIntrinsic(tag.name) || tag.name === "dialog" || !/^(?:alert)?dialog$/.test(role ?? "")) return null;
        if (attrs.has("popover")) return null;
        return `<${tag.name} role="${role}">：div でダイアログを作らない。<dialog> を showModal() で開く`;
      }),
  },
  {
    // type="number" の入力欄（<input> と、属性を input に渡す部品）
    id: "COMPONENTS-029",
    check: () =>
      eachTag(sets.code, (tag, attrs) =>
        literal(attrs.get("type")) === "number" && (tag.name === "input" || /Input$|Field$/.test(tag.name)) ? `<${tag.name} type="number">：量を入れる欄は NumberField を使う` : null,
      ),
  },
  {
    // window.confirm(…) と、同じファイルに confirm という名前の関数がないときの confirm(…)。globalThis.confirm と self.confirm も見る
    id: "FORM-014",
    check: () =>
      sets.code.flatMap(file => {
        const text = stripComments(read(file));
        // 同じファイルで confirm という名前を決めているか：宣言、分割代入、引数（(confirm) => …、function f(confirm)）
        const local = /(?:function\s+confirm\b|(?:const|let|var)\s+confirm\b|[{,]\s*confirm\s*[,}:]|[(,]\s*confirm\s*[,):=])/.test(text);
        return [...text.matchAll(/(?:\b(?:window|globalThis|self)\s*\.\s*|(?<![\w$.]))confirm\s*\(/g)]
          .filter(m => !(local && !/\./.test(m[0])))
          .filter(m => !/function\s+$/.test(text.slice(Math.max(0, m.index - 20), m.index)))
          .map(m => ({ file, line: lineAt(text, m.index), detail: `${m[0].replace(/\s+/g, "")}…)：移動の確認は confirmLeave で出す` }));
      }),
  },
  {
    // 文字の要素（<text>、<tspan>）を回すもの：transform の rotate(…)、rotate の属性、style の rotate と縦書き、rotate-* のクラス。
    // グラフの部品（components/chart/ と components/*-chart/）では、ほかの HTML の要素に付けた rotate も見る（HTML で書いた軸の名前）。
    // 模様の patternTransform="rotate(45)" は、文字ではないので見ない
    id: "CHART-006",
    check: () =>
      eachTag(sets.code, (tag, attrs, file) => {
        const isText = tag.name === "text" || tag.name === "tspan";
        if (!isText && !(chartFiles.includes(file) && isIntrinsic(tag.name) && tag.name !== "pattern")) return null;
        const hit =
          rotates(attrs.get("transform")) ||
          (isText && attrs.has("rotate")) ||
          rotates(attrs.get("style")) ||
          rotateClass(attrs.get("className")) ||
          rotateClass(attrs.get("class"));
        return hit ? `<${tag.name}> を回している：項目の軸の名前を斜めにしない。間引きと切り詰めにする` : null;
      }),
  },
];
