// パッケージを、使う側と同じ形で読み込めるかを確かめる。
// - @knk1313/plain-ui/icons からアイコンを読み込める
// - @knk1313/plain-ui/tokens.css を Tailwind CSS v4 で読み込み、トークンのクラスと書体が生成される
// 依存パッケージを入れてから（pnpm install）実行する。

import { execFileSync } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

/* 1. アイコン */
const icons = await import("@knk1313/plain-ui/icons");
for (const name of ["FolderIcon", "TrashIcon", "XIcon"]) {
  if (!icons[name]) errors.push(`@knk1313/plain-ui/icons から ${name} を読み込めない`);
}

/* 2. tokens.css を Tailwind CSS v4 で読み込む */
const out = join(mkdtempSync(join(tmpdir(), "plain-ui-")), "out.css");
execFileSync(join(root, "node_modules/.bin/tailwindcss"), ["-i", join(root, "test/fixture/input.css"), "-o", out], { cwd: root, stdio: "pipe" });
const css = readFileSync(out, "utf8");
const expect = [
  [".bg-card", "bg-card のクラス"],
  [".text-danger-text", "text-danger-text のクラス"],
  [".bg-overlay\\/50", "bg-overlay/50 のクラス"],
  ["--card:", "card のトークン"],
  ["Noto Sans JP Variable", "font-sans の書体"],
  ["border-color: var(--border)", "枠線の既定の色"],
  ["text-box: trim-both cap alphabetic", "text-trim のクラス"],
];
for (const [needle, label] of expect) if (!css.includes(needle)) errors.push(`生成した CSS に ${label}（${needle}）がない`);

if (errors.length) {
  console.error(`パッケージの検査：${errors.length}件の問題`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log("パッケージの検査：問題なし（アイコンの読み込み、tokens.css の生成）");
