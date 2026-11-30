// tokens/tokens.json から tokens/tokens.css を生成する。
// --check を付けると書き込まず、tokens.css が最新でなければ終了コード1で終わる。
//
// 出力の形（Tailwind CSS v4）。light と dark の2モード、light が既定の形で固定している。
// meta.modes と meta.defaultMode がこの前提に合っているかは、check-tokens.mjs が確かめる。
// - :root にライトの値、ダークの条件の下にダークの値を、トークン名そのままのCSS変数で置く
// - accent の色ごとに、:root[data-accent="<色>"] の下で、meta.accent.tokens のトークンだけを palette の段の値で上書きする。
//   属性がないとき（mono）は neutral の値のまま。段は CSS変数にもクラスにもせず、値を直接書く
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
const SECTIONS = ["neutral", "semantic", "chart", "external"];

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
const accentCss = Object.keys(tokens.accent ?? {}).map(color => {
  const sel = `:root[data-accent="${color}"]`;
  return `/* アクセント：${color} */
${sel} {
${accentBlock("  ", color, "light")}
}

@media (prefers-color-scheme: dark) {
  ${sel}:not([data-theme="light"]) {
${accentBlock("    ", color, "dark")}
  }
}

${sel}[data-theme="dark"] {
${accentBlock("  ", color, "dark")}
}
`;
}).join("\n");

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
