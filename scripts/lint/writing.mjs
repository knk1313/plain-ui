// 画面の文言の決まり（docs/writing/）。
// 調べるファイルは、部品、ストーリー、見本のページのすべて（sets.code）。部品の既定の文言も、ストーリーと見本のページの文言も、
// 利用者が読む文言として同じ決まりを守る。コメントは読まない（stripComments）。
// 画面の文言かどうかは、構文木なしには決めきれないので、決まりごとに、文言と分かる所だけを見る：
// - JSX の要素の中の文字（jsxTexts、jsxChildrenText）
// - 文言を渡す属性（label、title、description、confirmLabel など）の、文字だけの値
// - 文字列の値（strings）。日本語の言い回しや絵文字のように、コードの文字列には出ないものを探すときだけ使う

import { jsxAttrs, jsxChildrenText, jsxLiteral, jsxTags, jsxTexts, sets, strings } from "./shared.mjs";

// 属性の値が、文字だけ（"…"、{"…"}、{`…`}）なら、その文字を返す
const literal = jsxLiteral;

// 文言を渡す属性。ボタンの文言を渡す属性は、*Label の形のうち、ボタンに出すもの
const buttonLabelProps = new Set(["confirmLabel", "cancelLabel", "actionLabel", "acceptLabel", "submitLabel", "removeLabel", "pendingLabel"]);
const textProps = new Set(["label", "title", "description", "message", "aria-label", "placeholder", "alt", "heading", ...buttonLabelProps]);

// ボタンとリンクの要素の名前
const isButton = name => name === "button" || /^[A-Z]\w*Button$/.test(name) || name === "Button";
const isLink = name => name === "a" || /^[A-Z]\w*Link$/.test(name) || name === "LinkButton";

// 属性のうち、文言を渡すものの文字だけの値を、行の番号つきで返す
function textAttrs(file, names = textProps) {
  return jsxTags(file).flatMap(tag =>
    [...jsxAttrs(tag.attrs)].flatMap(([name, value]) => {
      const text = names.has(name) ? literal(value) : null;
      return text ? [{ tag, name, value: text, line: tag.line }] : [];
    }),
  );
}

// 絵文字（絵文字で表示する文字と、異体字セレクタ U+FE0F で絵文字にした文字）。© や → のような記号は入れない
const emoji = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\u{FE0F}/u;
// 調子を強める ！。英字の ! は、否定の演算子（!open）と区別するため、語の後に付いて、後ろに識別子が続かないものだけ
const exclamation = /！|(?<=[\p{L}\p{N}）)」])!(?![\w=(!.])/u;
// 日本語の文字
const japanese = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;
// 呼びかけ（「さあ、」で始まる文）。docs の例の「さあ」だけを探す。ほかの呼びかけは、言い方が決まらないので見ない
const callout = /(?:^|[。\s])さあ[、，！!]/;

export const rules = [
  {
    // ボタンの中の文字か、ボタンの文言を渡す属性が「OK」「はい」「いいえ」だけのもの。<input type="submit" value="OK"> も見る
    id: "WRITING-004",
    check: () => {
      const vague = /^(?:OK|Ok|ok|オーケー|はい|いいえ|Yes|No)[。.]?$/;
      return sets.code.flatMap(file => {
        const found = [];
        for (const tag of jsxTags(file)) {
          const attrs = jsxAttrs(tag.attrs);
          const isSubmit = tag.name === "input" && /^(?:submit|button|reset)$/.test(literal(attrs.get("type")) ?? "");
          const text = isButton(tag.name) ? jsxChildrenText(file, tag) : isSubmit ? literal(attrs.get("value")) : null;
          if (text && vague.test(text)) found.push({ file, line: tag.line, detail: `<${tag.name}>${text}：押すと何が起きるかを書く` });
        }
        for (const { tag, name, value, line } of textAttrs(file, buttonLabelProps)) {
          if (vague.test(value)) found.push({ file, line, detail: `<${tag.name} ${name}="${value}">：押すと何が起きるかを書く` });
        }
        return found;
      });
    },
  },
  {
    // docs に挙げた回りくどい言い方：〜することができ（ます）、〜が可能です、〜を行います（過去の形も）。
    // 日本語の言い回しなので、文字列の値と JSX の中の文字のすべてを見る
    id: "WRITING-010",
    check: () => {
      const wordy = /することができ|が可能(?:です|でした|となります|になります)|を行(?:います|いました)/;
      return sets.code.flatMap(file =>
        [...strings(file), ...jsxTexts(file)].flatMap(({ value, line }) => (wordy.test(value) ? [{ file, line, detail: `「${value.match(wordy)[0]}」：「〜できます」「〜します」と短く書く` }] : [])),
      );
    },
  },
  {
    // 絵文字、！、「さあ、」。絵文字と全角の ！ と「さあ」は、コードの文字列には出ないので、文字列の値のすべてを見る。
    // 英字の ! は、JSX の中の文字と、文言を渡す属性の値と、日本語を含む文字列の値だけを見る
    id: "WRITING-014",
    check: () =>
      sets.code.flatMap(file => {
        const found = new Map(); // 行 -> 説明（同じ行の重なりを1つにする）
        const add = (line, value, what) => found.has(line) || found.set(line, `「${value.length > 30 ? `${value.slice(0, 30)}…` : value}」：${what}`);
        const test = (value, line, ascii) => {
          if (emoji.test(value)) add(line, value, "絵文字で調子を強めない");
          else if ((ascii ? exclamation : /！/).test(value)) add(line, value, "感嘆符で調子を強めない");
          else if (callout.test(value)) add(line, value, "「さあ」のような呼びかけを書かない");
        };
        // 日本語を含む文字列は画面の文言なので、英字の ! も見る
        for (const { value, line } of strings(file)) test(value, line, japanese.test(value));
        for (const { value, line } of jsxTexts(file)) test(value, line, true);
        for (const { value, line } of textAttrs(file)) test(value, line, true);
        return [...found].map(([line, detail]) => ({ file, line, detail }));
      }),
  },
  {
    // リンク（a、TextLink、LinkButton、*Link）の中の文字が「こちら」「ここ」「詳しくはこちら」のようなもの
    id: "WRITING-018",
    check: () => {
      const vague = /^(?:詳しくは|詳細は)?(?:こちら|ここ)(?:から|へ|を(?:クリック|押す|見る|参照))?[。.]?$|^(?:click here|here)$/i;
      return sets.code.flatMap(file =>
        jsxTags(file).flatMap(tag => {
          if (!isLink(tag.name)) return [];
          const text = jsxChildrenText(file, tag);
          return text && vague.test(text) ? [{ file, line: tag.line, detail: `<${tag.name}>${text}：リンク先が分かる言葉にする` }] : [];
        }),
      );
    },
  },
  {
    // docs/writing/notation.md でひらがなで書くと決めた語の、漢字の表記：下さい、致します、出来る、全て、又は、及び。
    // 日本語の言い回しなので、文字列の値と JSX の中の文字のすべてを見る。
    // 「一致します」「誘致します」「影響が及びます」「出来事」は、別の語なので通す
    id: "WRITING-022",
    check: () => {
      const kanji = /下さ[いっるり]|(?<![一合誘招送拉引])致し(?:ま[すせし]|て|た)|(?<!上)出来(?:[るたてずれ]|ま[すせし]|な[いか]|そう)(?!て)|全て|又は|及び(?!ま[すせし]|腰|そう)/;
      return sets.code.flatMap(file =>
        [...strings(file), ...jsxTexts(file)].flatMap(({ value, line }) => (kanji.test(value) ? [{ file, line, detail: `「${value.match(kanji)[0]}」：ひらがなで書く` }] : [])),
      );
    },
  },
];
