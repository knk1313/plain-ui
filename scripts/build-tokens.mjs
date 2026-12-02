// tokens/tokens.json から tokens/tokens.css と tokens/tokens.values.json を生成する。
// --check を付けると書き込まず、どちらかが最新でなければ終了コード1で終わる。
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
//
// 値だけの JSON（tokens.values.json）の形。React Native のような、CSS を読めない画面から値を引くために配る。
// - color.light と color.dark に、tokens.css と同じトークン名で値を置く
// - accent.<色>.light|dark に、meta.accent.tokens のトークンの値を、段の参照を解決して置く。白黒（mono）は neutral の値
// - アクセントの段（palette）は、tokens.css と同じく出さない。段を直接使わず、トークンから選ぶため
// - font に、書体の名前と CSS の書体の並びを置く
// - 色はすべて #rrggbb の16進にする（空白で区切った hsl() は、React Native の版によって読めないため）。
//   コントラスト比の検査は、check-tokens.mjs が hsl() の値のまま行う

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokens = JSON.parse(readFileSync(join(root, "tokens/tokens.json"), "utf8"));
const outPath = join(root, tokens.meta.output.css);
const jsonPath = join(root, tokens.meta.output.json);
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

// hsl(H S% L%) を #rrggbb にする。形は check-tokens.mjs が先に確かめている
const toHex = value => {
  const m = /^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)$/.exec(value);
  if (!m) throw new Error(`値「${value}」が hsl(H S% L%) の形でない。pnpm check:tokens で確かめる`);
  const h = Number(m[1]), s = Number(m[2]) / 100, l = Number(m[3]) / 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map(c => Math.round(c * 255).toString(16).padStart(2, "0")).join("")}`;
};
const MODES = tokens.meta.modes;
const byMode = pick => Object.fromEntries(MODES.map(mode => [mode, pick(mode)]));
const accentValues = (color, mode) => Object.fromEntries(ACCENT_TOKENS.map(name => [
  name,
  toHex(color === tokens.meta.accent.default ? tokens.neutral[name][mode] : resolveRef(tokens.accent[color][name][mode]).value),
]));
const values = {
  meta: {
    name: tokens.meta.name,
    version: tokens.meta.version,
    description: "Plain UIのトークンの値。tokens.jsonから生成するファイルで、手で編集しない。色は#rrggbbの16進。",
    modes: MODES,
    defaultMode: tokens.meta.defaultMode,
    defaultAccent: tokens.meta.accent.default,
  },
  color: byMode(mode => Object.fromEntries(entries.map(e => [e.name, toHex(e[mode])]))),
  accent: Object.fromEntries([tokens.meta.accent.default, ...Object.keys(tokens.accent ?? {})]
    .map(color => [color, byMode(mode => accentValues(color, mode))])),
  font: {
    // CSS の書体の並びの先頭。React Native では、書体を読み込むときに付けた名前を使う
    sansFamily: tokens.font.sans.split(",")[0].trim().replace(/^"|"$/g, ""),
    sans: tokens.font.sans,
    package: tokens.font.import,
  },
};
const json = `${JSON.stringify(values, null, 2)}\n`;

const outputs = [
  { label: tokens.meta.output.css, path: outPath, text: css },
  { label: tokens.meta.output.json, path: jsonPath, text: json },
];
if (process.argv.includes("--check")) {
  const stale = outputs.filter(o => (existsSync(o.path) ? readFileSync(o.path, "utf8") : "") !== o.text);
  for (const o of stale) console.error(`${o.label} が tokens.json と合っていない。pnpm build:tokens で生成し直す`);
  if (stale.length) process.exit(1);
  console.log(`${outputs.map(o => o.label).join(" と ")} は最新（トークン${entries.length}個）`);
} else {
  for (const o of outputs) writeFileSync(o.path, o.text);
  console.log(`${outputs.map(o => o.label).join(" と ")} を生成した（トークン${entries.length}個）`);
}
