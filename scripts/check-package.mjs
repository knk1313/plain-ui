// パッケージを、使う側と同じ形で読み込めるかを確かめる。
// 公開するまでは、pnpm pack で作った tgz を test/fixture/.pack/node_modules に展開し、そこから読み込む。
// - @knk1313/plain-ui/icons からアイコンを読み込める
// - @knk1313/plain-ui/components からコンポーネントを読み込んで描ける。状態を持つ部品に "use client" が付いている
// - @knk1313/plain-ui/tokens.css を Tailwind CSS v4 で読み込み、トークンのクラスと書体、コンポーネントのクラスが生成される
// - docs/ のドキュメントが、サブフォルダの中まですべて入っていて、相対リンクの先がパッケージの中にある
// - package.json の sideEffects が ["*.css"] である（CSS だけを副作用ありとし、使わない部品を使う側のバンドラーが取り除けるようにする）
// - npm に公開できる形である（private がない、publishConfig.access が public、license と LICENSE がある、ストーリーとテストが入っていない）
// 依存パッケージを入れてから実行する。コンポーネントのビルドは、pnpm pack の前に prepack が行う。

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];

/* 0. pnpm pack で作った tgz を展開する */
const work = join(root, "test/fixture/.pack");
rmSync(work, { recursive: true, force: true });
const pkgDir = join(work, "node_modules/@knk1313/plain-ui");
mkdirSync(pkgDir, { recursive: true });
execFileSync("pnpm", ["pack", "--pack-destination", work], { cwd: root, stdio: "pipe" });
const tgz = readdirSync(work).find(f => f.endsWith(".tgz"));
execFileSync("tar", ["-xzf", join(work, tgz), "-C", pkgDir, "--strip-components=1"]);
const pkg = path => pathToFileURL(join(pkgDir, path)).href;
const packed = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
const exportsOf = packed.exports;

/* 1. アイコン */
const icons = await import(pkg(exportsOf["./icons"].default));
for (const name of ["FolderIcon", "TrashIcon", "XIcon"]) {
  if (!icons[name]) errors.push(`@knk1313/plain-ui/icons から ${name} を読み込めない`);
}

/* 2. コンポーネント */
const components = await import(pkg(exportsOf["./components"].default));
for (const name of ["Button", "Badge", "Banner", "Field", "Header", "NavGroup", "SortableHeader"]) {
  if (!components[name]) errors.push(`@knk1313/plain-ui/components から ${name} を読み込めない`);
}
if (components.Button) {
  const html = renderToStaticMarkup(createElement(components.Button, { variant: "primary" }, "保存する"));
  if (!html.includes("bg-primary") || !html.includes('type="button"')) errors.push(`Button を描けない（${html}）`);
}
for (const file of ["dist/components/header/Header.js", "dist/components/nav-group/NavGroup.js"]) {
  if (!readFileSync(join(pkgDir, file), "utf8").startsWith('"use client"')) errors.push(`${file} に "use client" がない`);
}

/* 3. tokens.css を Tailwind CSS v4 で読み込む */
const input = join(work, "input.css");
// .pack/ に置くので、見本の HTML への @source を1つ上に向け直す。向け直せなければ、原因を書いて止める
const fixtureCss = readFileSync(join(root, "test/fixture/input.css"), "utf8");
const sourceLine = '@source "./index.html";';
if (!fixtureCss.includes(sourceLine)) {
  console.error(`パッケージの検査：test/fixture/input.css に ${sourceLine} がない。検査を直すか、この行を戻す`);
  process.exit(1);
}
writeFileSync(input, fixtureCss.replace(sourceLine, '@source "../index.html";'));
const out = join(work, "out.css");
execFileSync(join(root, "node_modules/.bin/tailwindcss"), ["-i", input, "-o", out], { cwd: work, stdio: "pipe" });
const css = readFileSync(out, "utf8");
const expect = [
  [".bg-card", "bg-card のクラス"],
  [".text-danger-text", "text-danger-text のクラス"],
  [".bg-overlay\\/50", "bg-overlay/50 のクラス"],
  ["--card:", "card のトークン"],
  ["Noto Sans JP Variable", "font-sans の書体"],
  ["border-color: var(--border)", "枠線の既定の色"],
  ["text-box: trim-both cap alphabetic", "text-trim のクラス"],
  // index.html には書かず、コンポーネントだけが使うクラス
  [".bg-inactive-surface", "Badge の bg-inactive-surface のクラス"],
  [".aria-invalid\\:border-danger-icon", "Input の aria-invalid:border-danger-icon のクラス"],
];
for (const [needle, label] of expect) if (!css.includes(needle)) errors.push(`生成した CSS に ${label}（${needle}）がない`);

/* 4. ドキュメント。使う側のAIのエージェントが node_modules の中から読む。サブフォルダ（docs/components/ など）の中も見る */
const listDocs = (dir, prefix = "") =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
        entry.isDirectory()
          ? listDocs(join(dir, entry.name), `${prefix}${entry.name}/`)
          : entry.name.endsWith(".md")
            ? [`${prefix}${entry.name}`]
            : [],
      )
    : [];
const docs = listDocs(join(root, "docs"));
const packedDocs = new Set(listDocs(join(pkgDir, "docs")));
for (const file of docs) {
  if (!packedDocs.has(file)) {
    errors.push(`パッケージに docs/${file} がない`);
    continue;
  }
  // 相対リンクの先が、パッケージの中にあるか（README.md のような、files に含まれないものを指していないか）。リンクは、そのファイルのある場所から辿る
  const text = readFileSync(join(pkgDir, "docs", file), "utf8");
  for (const [, href] of text.matchAll(/\]\((?!https?:|#)([^)#\s]+)/g)) {
    if (!existsSync(join(pkgDir, "docs", dirname(file), href))) errors.push(`docs/${file} のリンク ${href} の先が、パッケージの中にない`);
  }
}

/* 5. sideEffects。外すと使わない部品が残りうる。false にすると、JS から読み込んだ tokens.css が取り除かれうる */
if (JSON.stringify(packed.sideEffects) !== JSON.stringify(["*.css"])) {
  errors.push(`package.json の sideEffects が ["*.css"] でない（${JSON.stringify(packed.sideEffects)}）`);
}

/* 6. npm に公開できる形か。private のままだと npm publish が断る。スコープ付きのパッケージは、access を public にしないと初めの公開で断られる */
if (packed.private) errors.push("package.json に private: true があり、npm に公開できない");
if (packed.publishConfig?.access !== "public") errors.push(`package.json の publishConfig.access が public でない（${packed.publishConfig?.access}）`);
for (const field of ["license", "repository", "description"]) {
  if (!packed[field]) errors.push(`package.json に ${field} がない`);
}
if (!existsSync(join(pkgDir, "LICENSE"))) errors.push("パッケージに LICENSE がない");
// 使う側のツール（バンドラーなど）が package.json を読めるように、exports に載せる
if (exportsOf["./package.json"] !== "./package.json") errors.push('package.json の exports に "./package.json" がない');
// ストーリーとテストは配布しない（tsconfig.build.json で除いている）
const listFiles = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => (entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)]));
for (const file of listFiles(join(pkgDir, "dist"))) {
  if (/\.(stories|test)\.(js|d\.ts)$/.test(file)) errors.push(`パッケージに ${file.slice(pkgDir.length + 1)} が入っている`);
}

rmSync(work, { recursive: true, force: true });

if (errors.length) {
  console.error(`パッケージの検査：${errors.length}件の問題`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log("パッケージの検査：問題なし（アイコンとコンポーネントの読み込み、tokens.css の生成、sideEffects、ドキュメント、公開の設定）");
