#!/usr/bin/env node
// 使う側のプロジェクトのコードが、Plain UI の決まり（docs/）を守っているかを調べる。パッケージの bin（plain-ui-lint）。
//   npx plain-ui-lint            コマンドを実行したフォルダの中をすべて調べる
//   npx plain-ui-lint src app    フォルダ（かファイル）を選ぶ
// 決まりの検査そのものは scripts/lint.mjs で、plain-ui の中の pnpm lint と同じルールを使う。
// node_modules、dist、build、out、coverage、. で始まるフォルダ、テスト、設定のファイルは調べない。
// package.json は、コマンドを実行したフォルダのものを読む（入れてはいけない依存パッケージを調べる）。
// 決まりの例外は、pnpm lint と同じく、理由を付けた // lint-ignore <決まりの名前> <理由> で書く。

import { existsSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
if (args.includes("-h") || args.includes("--help")) {
  console.log(`使い方：plain-ui-lint [フォルダ…]

使う側のコードが、Plain UI の決まりを守っているかを調べます。
フォルダを省くと、コマンドを実行したフォルダの中をすべて調べます。
決まりのドキュメントは node_modules/@knk1313/plain-ui/docs/ にあります。`);
  process.exit(0);
}
const unknown = args.filter(a => a.startsWith("-"));
const missing = args.filter(a => !a.startsWith("-") && !existsSync(a));
if (unknown.length || missing.length) {
  for (const a of unknown) console.error(`plain-ui-lint：${a} というオプションはない（--help で使い方を出す）`);
  for (const a of missing) console.error(`plain-ui-lint：${a} が見つからない`);
  process.exit(2);
}

// lint.mjs と shared.mjs は、読み込むときにこの値を見る。分野の引数と取り違えないように、引数は渡さない
process.env.PLAIN_UI_LINT_TARGETS = JSON.stringify((args.length ? args : ["."]).map(a => resolve(a)));
process.argv = process.argv.slice(0, 2);
await import("./lint.mjs");
