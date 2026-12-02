// 色の決まり（docs/color/）。
// 部品、ストーリー、見本のページのクラス（sets.code）を調べる。ストーリーと見本のページも、使う側の画面と同じ決まりを守る。
// CSS（sets.css）は、クラスの形では書けない分（var(--color-blue-500)、linear-gradient() など）だけを調べる。
// テストは、わざと決まりから外れた形を描いて確かめることがあるので、どの組にも入れていない（shared.mjs）。

import { join } from "node:path";
import { classes, lineAt, packageRoot, read, sets, splitClass, stripComments } from "./shared.mjs";

// Tailwind の生カラーパレットの名前（tokens.css には出していない）
const palette = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|taupe|mauve|mist|olive";
const shade = "50|100|200|300|400|500|600|700|800|900|950";
const rawColor = `(?:(?:${palette})-(?:${shade})|black|white)`;
// トークンの色の名前（tokens.css の --color-*）。tokens.css は tokens.json から作る生成物なので、ここから引けば足し忘れない
const tokens = [...read(join(packageRoot, "tokens", "tokens.css")).matchAll(/--color-([a-z0-9-]+)\s*:/g)].map(m => m[1]);
const tokenColor = `(?:${[...new Set(tokens)].sort((a, b) => b.length - a.length).join("|")})`;
// 色を取るユーティリティの頭（bg-、text-、border-t- など）
const colorUtility = "(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|inset-ring|outline|divide|fill|stroke|from|via|to|shadow|inset-shadow|drop-shadow|text-shadow|accent|caret|decoration|placeholder)";
// 不透明度の修飾（/50、/[0.5]、/(--alpha)）
const alpha = "(?:/(?:\\d+|\\[[^\\]]+\\]|\\([^)]+\\)))";

// クラスを1つずつ見るルールを作る。test は splitClass の結果を受け取り、外れていれば説明を返す
function byClass(files, test) {
  return () =>
    files.flatMap(file =>
      classes(file).flatMap(({ token, line }) => {
        const detail = test(splitClass(token), token);
        return detail ? [{ file, line, detail }] : [];
      }),
    );
}

// 文字列か CSS の本文を、正規表現で探すルールを作る（コメントは除く）
function byText(files, re, detail) {
  return () =>
    files.flatMap(file => {
      const text = stripComments(read(file));
      return [...text.matchAll(re)].map(m => ({ file, line: lineAt(text, m.index), detail: detail(m) }));
    });
}

const rawColorClass = new RegExp(`^${colorUtility}-${rawColor}${alpha}?$`);
const gradientClass = new RegExp(`^(?:bg-(?:gradient-to-[a-z]+|linear-\\S+|radial(?:-\\S+)?|conic(?:-\\S+)?)|(?:from|via|to)-(?:${rawColor}|${tokenColor}|transparent|current|inherit|\\[[^\\]]+\\]|\\([^)]+\\)|\\d+%)${alpha}?)$`);
const fadedText = new RegExp(`^text-(?:${tokenColor}|${rawColor}|current|inherit)${alpha}$`);
// 下が透ける面：面のトークンと白を、不透明度を付けて塗る。暗幕（bg-overlay/50、生の色なら bg-black/50）は LAYOUT-009 と COLOR-001 で見るので入れない。
// hover:bg-primary/90 のような、ボタンの押せる面の濃さを変える使い方も、下が透ける面ではないので入れない
const glassSurface = new RegExp(`^bg-(?:background|card|popover|muted|white)${alpha}$`);
const backdropFilter = /^backdrop-(?:blur|brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia|filter)(?:-|$)/;

const each = list => list.flatMap(f => f());

export const rules = [
  {
    // bg-blue-500、text-white、border-gray-200/50 など、色を取るユーティリティに生のパレットの色を書いたもの。
    // CSS とコードの文字列では、パレットの変数（var(--color-blue-500)）も探す
    id: "COLOR-001",
    check: () =>
      each([
        byClass(sets.code, ({ utility }) => rawColorClass.test(utility) && `${utility} は生のパレットの色。トークンのクラスを使う`),
        byText([...sets.code, ...sets.css], new RegExp(`--color-(?:${palette})-(?:${shade})\\b`, "g"), m => `${m[0]} は生のパレットの色。トークンを使う`),
      ]),
  },
  {
    // 色を取るユーティリティの頭の直後で、テンプレートリテラルの ${…} や文字列の連結をつなぐもの（`bg-${variant}-solid`、"text-" + tone）。
    // id や key（`${id}-label`、`gap-${i}`）も同じ形で組み立てるので、色を取るユーティリティの頭に限る
    id: "COLOR-002",
    check: () =>
      each([
        byText(sets.code, new RegExp(`(?<![\\w-])(?:[\\w\\[\\]&@*-]+:)*!?-?${colorUtility}-\\$\\{`, "g"), m => `${m[0]}…} はクラス名を組み立てている。クラス名をそのまま書いた表から選ぶ`),
        byText(sets.code, new RegExp(`(?<![\\w-])(?:[\\w\\[\\]&@*-]+:)*!?-?${colorUtility}-["'\`]\\s*\\+`, "g"), m => `${m[0].replace(/["'`]\s*\+$/, "")}" + … はクラス名を連結で組み立てている。クラス名をそのまま書いた表から選ぶ`),
      ]),
  },
  {
    // dark: の条件を付けたクラス（dark:bg-card、md:dark:text-white など）
    id: "COLOR-008",
    check: byClass(sets.code, ({ variants }, token) => variants.includes("dark") && `${token} は dark: のクラス。トークンがモードで切り替わる`),
  },
  {
    // グラデーションのクラス（bg-gradient-to-r、bg-linear-to-r、bg-radial、from-*、via-*、to-*）と、
    // コードの文字列と CSS の linear-gradient() などの関数
    id: "COLOR-009",
    check: () =>
      each([
        byClass(sets.code, ({ utility }) => gradientClass.test(utility) && `${utility} はグラデーション。単色のトークンで塗る`),
        byText([...sets.code, ...sets.css], /\b(?:repeating-)?(?:linear|radial|conic)-gradient\(/g, m => `${m[0]} はグラデーション。単色のトークンで塗る`),
      ]),
  },
  {
    // 文字の色のトークンや生の色に、不透明度を付けたもの（text-foreground/60）。
    // text-sm/6 は文字の大きさと行の高さなので、色の名前のときだけを見る。無効の部品の opacity-50 は、要素ごと薄くするもので、この決まりの対象ではない
    id: "COLOR-010",
    check: byClass(sets.code, ({ utility }) => fadedText.test(utility) && `${utility} は不透明度で文字を薄くしている。text-muted-foreground を使う`),
  },
  {
    // 背景を透かしてぼかすクラス（backdrop-blur-md など）と、面のトークンや白を半透明にした背景（bg-card/80、bg-white/10）。
    // CSS では backdrop-filter を探す。backdrop:（::backdrop の条件）の背景の色は、暗幕の決まり（LAYOUT-009）で見る。ぼかしは、暗幕に付けても探す
    id: "COLOR-011",
    check: () =>
      each([
        byClass(sets.code, ({ variants, utility }) => (backdropFilter.test(utility) || (!variants.includes("backdrop") && glassSurface.test(utility))) && `${utility} は下が透ける面を作る。bg-card や bg-popover で塗る`),
        byText(sets.css, /(?:-webkit-)?backdrop-filter\s*:/g, () => "backdrop-filter は下が透ける面を作る。面のトークンで塗る"),
      ]),
  },
];
