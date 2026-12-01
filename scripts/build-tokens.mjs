// tokens/tokens.json から tokens/tokens.css を生成する。
// --check を付けると書き込まず、tokens.css が最新でなければ終了コード1で終わる。
//
// 出力の形（Tailwind CSS v4）。light と dark の2モード、light が既定の形で固定している。
// meta.modes と meta.defaultMode がこの前提に合っているかは、check-tokens.mjs が確かめる。
// - :root にライトの値、ダークの条件の下にダークの値を、トークン名そのままのCSS変数で置く
// - accent の色ごとに、:root[data-accent="<色>"] の下で、meta.accent.tokens のトークンだけを palette の段の値で上書きする。
//   属性がないとき（mono）は neutral の値のまま。段は CSS変数にもクラスにもせず、値を直接書く
// - 同じ値を、ルートの中の要素に付けた data-accent="<色>" の下にも出す。その要素の中だけ、アクセントが切り替わる
//   （ColorPicker の色の見本。ルートの色を選び直さずに、色ごとの primary を並べて見せるため）。
//   ルートの中の data-accent="mono" は、ルートでほかの色を選んでいても、その要素の中だけを neutral の値に戻す
// - @theme inline で --color-<トークン名> に結び付け、bg-card や text-danger-text などのクラスを生成させる
// - 入力欄やスクロールバーがモードに合うように、color-scheme も出力する
// - 書体のパッケージを読み込み、@theme の --font-sans に結び付ける
// - 枠線の既定の色を border のトークンにする（Tailwind v4 の既定は currentColor のため）
// - アイコンと並べる文字の箱を字の高さに切り詰める text-trim のクラスを足す（Noto Sans JP は箱の中で字が上寄りのため）
// - ボタンのカーソルを指の形にする（Tailwind v4 の既定は矢印のため）
// - ビルドしたコンポーネント（dist/）を @source で読ませる（Tailwind v4 は既定で node_modules の中を読まないため）

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokens = JSON.parse(readFileSync(join(root, "tokens/tokens.json"), "utf8"));
const outPath = join(root, tokens.meta.output.css);
const SECTIONS = ["neutral", "semantic", "chart"];

const entries = SECTIONS.flatMap(section =>
  Object.entries(tokens[section] ?? {}).map(([name, t]) => ({ section, name, ...t })));

// 「{色.段}」を、palette の値に読み替える。形は check-tokens.mjs が先に確かめている
const resolveRef = ref => {
  const m = /^\{([a-z][a-z0-9-]*)\.([0-9]+)\}$/.exec(ref);
  const value = m && tokens.palette?.[m[1]]?.[m[2]];
  if (!value) throw new Error(`段の参照「${ref}」を palette で読めない。pnpm check:tokens で確かめる`);
  return { value, label: `${m[1]}-${m[2]}` };
};
const ACCENT_TOKENS = tokens.meta.accent.tokens;
const accentBlock = (indent, color, mode) => ACCENT_TOKENS
  .map(name => {
    const { value, label } = resolveRef(tokens.accent[color][name][mode]);
    return `${indent}--${name}: ${value}; /* ${label} */`;
  })
  .join("\n");
// 白黒（mono）は、neutral の値をそのまま書く。ルートの中の要素で、ほかの色から戻すときだけに使う
const monoBlock = (indent, mode) => ACCENT_TOKENS
  .map(name => `${indent}--${name}: ${tokens.neutral[name][mode]};`)
  .join("\n");
// ルートに付けたときと、ルートの中の要素に付けたときの、2つのセレクター。
// 中の要素のセレクターは、ルートのダークの条件を先祖に書く（data-theme はルートにだけ付くため）
const accentRule = (color, body) => {
  const attr = `[data-accent="${color}"]`;
  const light = color === "mono" ? `:root ${attr}` : `:root${attr},\n:root ${attr}`;
  const media = color === "mono"
    ? `:root:not([data-theme="light"]) ${attr}`
    : `:root${attr}:not([data-theme="light"]),\n  :root:not([data-theme="light"]) ${attr}`;
  const dark = color === "mono" ? `:root[data-theme="dark"] ${attr}` : `:root${attr}[data-theme="dark"],\n:root[data-theme="dark"] ${attr}`;
  return `/* アクセント：${color} */
${light} {
${body("  ", "light")}
}

@media (prefers-color-scheme: dark) {
  ${media} {
${body("    ", "dark")}
  }
}

${dark} {
${body("  ", "dark")}
}
`;
};
const accentCss = [
  ...Object.keys(tokens.accent ?? {}).map(color => accentRule(color, (indent, mode) => accentBlock(indent, color, mode))),
  accentRule(tokens.meta.accent.default, monoBlock),
].join("\n");

const block = (indent, mode) => SECTIONS
  .filter(section => entries.some(e => e.section === section))
  .map(section => [
    `${indent}/* ${section} */`,
    ...entries.filter(e => e.section === section).map(e => `${indent}--${e.name}: ${e[mode]};`),
  ].join("\n"))
  .join("\n\n");

const css = `/**
 * このファイルは自動生成されたファイルです。手で編集しないこと。
 * 値を変える際は、tokens.jsonを編集してからビルドし、checkを通すこと。
 */

@import "${tokens.font.import}";

/* ビルドしたコンポーネントのクラスを生成させる。使う側で @source を書かなくてよいように、ここで読ませる */
@source "../dist";

:root {
  color-scheme: light;

${block("  ", "light")}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;

${block("    ", "dark")}
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;

${block("  ", "dark")}
}

${accentCss}
@layer base {
  *, ::before, ::after, ::backdrop, ::file-selector-button {
    border-color: var(--border);
  }

  button:not(:disabled), [role="button"]:not(:disabled) {
    cursor: pointer;
  }
}

@theme {
  --font-sans: ${tokens.font.sans};
}

/* アイコンと並べる文字の箱を、字の高さに切り詰める。対応していないブラウザでは、何も変わらない */
@utility text-trim {
  text-box: trim-both cap alphabetic;
}

@theme inline {
${entries.map(e => `  --color-${e.name}: var(--${e.name});`).join("\n")}
}
`;

if (process.argv.includes("--check")) {
  const current = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";
  if (current !== css) {
    console.error(`${tokens.meta.output.css} が tokens.json と合っていない。pnpm build:tokens で生成し直す`);
    process.exit(1);
  }
  console.log(`${tokens.meta.output.css} は最新（トークン${entries.length}個）`);
} else {
  writeFileSync(outPath, css);
  console.log(`${tokens.meta.output.css} を生成した（トークン${entries.length}個）`);
}
