// パッケージを、使う側と同じ形で読み込めるかを確かめる。
// 公開するまでは、pnpm pack で作った tgz を test/fixture/.pack/node_modules に展開し、そこから読み込む。
// - @knk1313/plain-ui/icons からアイコンを読み込める
// - @knk1313/plain-ui/components からコンポーネントを読み込んで描ける。フックや createContext を使うファイルに "use client" が付いている
// - @knk1313/plain-ui/tokens.css を Tailwind CSS v4 で読み込み、トークンのクラスと書体、コンポーネントのクラスが生成される
// - @knk1313/plain-ui/tokens.values.json を読み込め、tokens.css と同じトークンの色が、ライトとダークで #rrggbb の形でそろっている
// - docs/ のドキュメントが、サブフォルダの中まですべて入っていて、相対リンクの先がパッケージの中にある
// - package.json の sideEffects が ["*.css"] である（CSS だけを副作用ありとし、使わない部品を使う側のバンドラーが取り除けるようにする）
// - npm に公開できる形である（private がない、publishConfig.access が public、license と LICENSE がある、ストーリーとテストが入っていない）
// - 使う側のフォルダで、bin の plain-ui-lint が動く（決まりから外れたコードを落とし、守ったコードを通す）
// 依存パッケージを入れてから実行する。コンポーネントのビルドは、pnpm pack の前に prepack が行う。

import { execFileSync, spawnSync } from "node:child_process";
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
checkUseClient(join(pkgDir, exportsOf["./components"].default));

// Next.js の App Router では、サーバーコンポーネントが書き出し口を読み込むと、"use client" の付いたファイルに当たるまでの
// ファイルをすべてサーバー用の react で読み込む。サーバー用の react には createContext や、useState・useEffect などのフックがない。
// そこで、書き出し口から "use client" を越えずにたどれるファイルが、それらを呼んでいないかを調べる。
// 自作のフック（use で始まる関数）を呼ぶファイルも、中で useEffect などを呼ぶので落とす。
// "use client" の付いたファイルだけから読み込まれる内部のファイル（buttonStyle.js など）は、たどらないので調べない
function checkUseClient(entry) {
  // サーバー用の react にもあるもの
  const serverSafe = new Set(["use", "useId", "useMemo", "useCallback", "useDebugValue"]);
  const isClient = text => /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use client["']/.test(text);
  const seen = new Set();
  const visit = file => {
    if (seen.has(file)) return;
    seen.add(file);
    if (!existsSync(file)) {
      errors.push(`${file.slice(pkgDir.length + 1)} がない（読み込み先をたどれない）`);
      return;
    }
    const text = readFileSync(file, "utf8");
    if (isClient(text)) return;
    // コメントの中の名前を拾わない
    const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    // フックを定義する行（function useXxx(）は、呼び出しに数えない
    const defined = new Set([...code.matchAll(/function\s+(use[A-Z]\w*)/g)].map(m => m[1]));
    const used = new Set();
    for (const [, name] of code.matchAll(/\b(use[A-Z]\w*|createContext)\s*\(/g)) {
      if (!serverSafe.has(name) && !defined.has(name)) used.add(name);
    }
    if (used.size) {
      errors.push(`${file.slice(pkgDir.length + 1)} はサーバーコンポーネントから読み込まれうるのに、${[...used].join("、")} を使う。先頭に "use client" を付けるか、"use client" の付いたファイルだけから読み込む`);
    }
    for (const [, spec] of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) visit(join(dirname(file), spec));
  };
  visit(entry);
  // たどれていなければ、検査が効いていない。Badge は "use client" の要らない部品
  const badge = join(pkgDir, "dist/components/badge/Badge.js");
  if (!seen.has(badge)) errors.push(`"use client" の検査で、書き出し口から ${badge.slice(pkgDir.length + 1)} をたどれなかった`);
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

/* 3.5 tokens.values.json。React Native のような、CSS を読めない画面が値だけを引く */
const valuesPath = exportsOf["./tokens.values.json"];
if (!valuesPath) errors.push('package.json の exports に "./tokens.values.json" がない');
else {
  const values = await import(pkg(valuesPath), { with: { type: "json" } }).then(m => m.default, e => {
    errors.push(`@knk1313/plain-ui/tokens.values.json を読み込めない（${e.message}）`);
    return null;
  });
  if (values) checkValues(values);
}
function checkValues(values) {
  const isHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/.test(v);
  // tokens.css の --color-* と、同じ名前がそろっているか
  const cssNames = [...readFileSync(join(pkgDir, "tokens/tokens.css"), "utf8").matchAll(/--color-([a-z0-9-]+)\s*:/g)].map(m => m[1]).sort();
  for (const mode of ["light", "dark"]) {
    const colors = values.color?.[mode] ?? {};
    const names = Object.keys(colors).sort();
    if (JSON.stringify(names) !== JSON.stringify(cssNames)) {
      const missing = cssNames.filter(n => !(n in colors)), extra = names.filter(n => !cssNames.includes(n));
      errors.push(`tokens.values.json の color.${mode} が tokens.css のトークンと合わない（足りない：${missing.join("、") || "なし"}、余分：${extra.join("、") || "なし"}）`);
    }
    for (const [name, v] of Object.entries(colors)) if (!isHex(v)) errors.push(`tokens.values.json の color.${mode}.${name} が #rrggbb の形でない（${v}）`);
    for (const [accent, modes] of Object.entries(values.accent ?? {})) {
      for (const name of ["primary", "ring"]) if (!isHex(modes?.[mode]?.[name])) errors.push(`tokens.values.json の accent.${accent}.${mode}.${name} が #rrggbb の形でない`);
    }
  }
  const defaultAccent = values.meta?.defaultAccent;
  if (!values.accent?.[defaultAccent]) errors.push(`tokens.values.json の accent に、既定のアクセント（${defaultAccent}）がない`);
  if (!values.font?.sansFamily) errors.push("tokens.values.json に font.sansFamily がない");
}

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

/* 7. リント。使う側のプロジェクトに見立てた .pack/ で、パッケージの bin を走らせる */
const bin = packed.bin?.["plain-ui-lint"];
if (!bin) errors.push("package.json の bin に plain-ui-lint がない");
else {
  mkdirSync(join(work, "src"), { recursive: true });
  // ESLint は plain-ui の中の作り方の決まり（RULES-004）なので、使う側では落とさない
  writeFileSync(join(work, "package.json"), JSON.stringify({ name: "app", private: true, devDependencies: { eslint: "9.0.0" } }));
  const lint = () => spawnSync(process.execPath, [join(pkgDir, bin), "src"], { cwd: work, encoding: "utf8" });
  writeFileSync(join(work, "src", "App.tsx"), 'export function App() {\n  return <p className="bg-card p-4 text-foreground">保存しました</p>;\n}\n');
  const good = lint();
  if (good.status !== 0) errors.push(`plain-ui-lint が、決まりを守ったコードを落とした（${(good.stderr || good.stdout).trim()}）`);
  // 生のパレットの色（COLOR-001）。エラーには、パッケージの中のドキュメントの場所を出す
  writeFileSync(join(work, "src", "Bad.tsx"), 'export function Bad() {\n  return <p className="bg-blue-500">保存しました</p>;\n}\n');
  const bad = lint();
  if (bad.status !== 1 || !bad.stderr.includes("COLOR-001") || !/node_modules[\\/]@knk1313[\\/]plain-ui[\\/]docs[\\/]/.test(bad.stderr)) {
    errors.push(`plain-ui-lint が、生のパレットの色を、パッケージの中のドキュメントの場所を付けて落とさない（終了コード ${bad.status}、${(bad.stderr || bad.stdout).trim()}）`);
  }
  // テンプレートの ${…} の中のクラス、入れ子のテンプレート、Tailwind CSS v4 の終わりの !（bg-red-500!）も見落とさない。
  // 外側のテンプレートで動きを止めた組（motion-reduce:transition-none）は、${…} の中の動きも守っているので落とさない
  writeFileSync(
    join(work, "src", "Bad.tsx"),
    [
      'import { Button } from "@knk1313/plain-ui/components";',
      'const motion = (open: boolean) => `motion-reduce:transition-none ${open ? "transition-opacity" : "transition-transform"}`;',
      "export function Bad({ open }: { open: boolean }) {",
      "  return (",
      "    <div className={motion(open)}>",
      '      <p className={`p-4 ${open ? "bg-blue-500" : "bg-card"}`}>保存しました</p>',
      '      <p className={`p-4 ${open ? `text-green-500 ${String({ open })}` : ""}`}>保存しました</p>',
      '      <p className="bg-red-500!">保存しました</p>',
      '      <Button className={`mt-4 ${open ? "bg-primary" : ""}`}>保存する</Button>',
      "    </div>",
      "  );",
      "}",
      "",
    ].join("\n"),
  );
  const hidden = lint().stderr;
  for (const found of ["Bad.tsx:6 bg-blue-500", "Bad.tsx:7 text-green-500", "Bad.tsx:8 bg-red-500", 'Bad.tsx:9 <Button className="bg-primary">']) {
    if (!hidden.includes(found)) errors.push(`plain-ui-lint が ${found} を見落とす（${hidden.trim()}）`);
  }
  if (!hidden.includes("：4件の問題")) errors.push(`plain-ui-lint が、4か所のほかも落とす（${hidden.trim()}）`);
}

rmSync(work, { recursive: true, force: true });

if (errors.length) {
  console.error(`パッケージの検査：${errors.length}件の問題`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log("パッケージの検査：問題なし（アイコンとコンポーネントの読み込み、tokens.css の生成、tokens.values.json の読み込み、sideEffects、ドキュメント、公開の設定、使う側のリント）");
