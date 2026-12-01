// PR で見た目がどこ変わったかを、前（基準の ref）と後（今の作業ツリー）の画像を撮って比べて調べる。
// pnpm check:visual [--base <ref>] [--only playground|components] [--grep "<title>|<title>"] [--out <ディレクトリ>] [--keep] [--no-fail]
//
// - 前の画像は、基準の ref（既定は origin/main、なければ main）の git worktree を一時ディレクトリに作り、
//   そこで pnpm screenshot / pnpm screenshot:components を動かして撮る。画像はリポジトリに置かない
//   （書体が macOS と Linux で違い、画像を置くとリポジトリも太るため。前と後は、同じ環境で撮って比べる）
// - 後の画像は、今のリポジトリで同じコマンドを動かして撮る（screenshots/ に書き出す。pnpm screenshot と同じ）
// - 比べた結果は visual-report/（--out で変えられる）に、変わった画像だけの前・後・差分と、summary.md、index.html で書く。
//   GITHUB_STEP_SUMMARY があれば、summary.md の中身をそこにも足す
// - 違いがあれば終了コード 1、なければ 0、撮れなかったときは 2。--no-fail を付けると、違いがあっても 0 にする（CI は、これで動かして PR を止めない）
// - --out は、空か、まだないか、この検査が作った（印のファイル .check-visual がある）ディレクトリだけを消して作り直す
// - --grep は部品のストーリーの title で絞る。--only を付けないときは、部品にだけ効かせる（見本のページには効かせない）
// - 環境変数 PW_PLAYGROUND_PORT / PW_CHAT_PORT / PW_LANDING_PORT / PW_SCREENS_PORT / PW_STORYBOOK_PORT / PW_CHROME_PATH は、pnpm screenshot と同じく後の側に効く。
//   前の側は、続けて動かすので同じポートでも足りるが、取り残しを避けて各ポートに 10 を足す
// - 時間：前の側の依存パッケージを入れる時間（store を使うので数十秒）と、画像を撮る時間が、前と後で2回かかる

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, appendFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync, inflateSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// 見た目が違うと数える基準。同じ環境で同じ ref を2回撮ると、違いは 0 になる（書体、動き、時刻を固定してあるため）。
// 1ピクセルの色の違いは、pixelmatch と同じ YIQ の距離で測り、0.1 を超えたものだけを違いとする。
// 0.1 は、同じ画面でも文字のふちの1段階の濃さが揺れるのを許し、色や位置の意図した変更は拾う値。
// 違うピクセルが画像の 0.0001 （1万分の1）を超えたら、変わったとする。小さな部品の画像（数千ピクセル）では1ピクセルまで許さず、
// 画面全体の画像（数百万ピクセル）では数百ピクセル（文字数文字ぶん）の違いから拾う
const PIXEL_THRESHOLD = 0.1;
const MAX_DIFF_RATIO = 0.0001;
// 一覧に載せる行数の上限（超えた分は件数だけ書く）
const LIST_LIMIT = 60;

// ---------- 引数 ----------

function parseArgs(argv) {
  const options = { base: undefined, only: undefined, grep: undefined, out: join(root, "visual-report"), keep: false, noFail: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = argv[++i];
      if (next === undefined) fail(`${arg} には値が要る`);
      return next;
    };
    if (arg === "--base") options.base = value();
    else if (arg === "--only") options.only = value();
    else if (arg === "--grep") options.grep = value();
    else if (arg === "--out") options.out = resolve(value());
    else if (arg === "--keep") options.keep = true;
    // 違いがあっても、終了コードを0にする（CI で、違いは知らせるだけにし、撮れなかったときだけ失敗にするため）
    else if (arg === "--no-fail") options.noFail = true;
    else fail(`知らない引数：${arg}`);
  }
  if (options.only !== undefined && options.only !== "playground" && options.only !== "components") {
    fail("--only は playground か components にする");
  }
  return options;
}

function fail(message) {
  console.error(`check:visual：${message}`);
  process.exit(2);
}

// ---------- 外のコマンド ----------

function git(args, cwd = root) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

// コマンドを動かし、出力はログのファイルに書く。失敗したら、ログの終わりを見せて止める
function run(label, command, args, { cwd, env = {}, log }) {
  const started = Date.now();
  console.log(`  ${label} ...`);
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  writeFileSync(log, output);
  if (result.status !== 0) {
    console.error(output.split("\n").slice(-40).join("\n"));
    throw new Error(`${label} に失敗した（全文：${log}）`);
  }
  console.log(`  ${label} 完了（${Math.round((Date.now() - started) / 1000)}秒）`);
}

// ---------- 画像を撮る ----------

// 撮る内容。playground は見本のページ（screenshots/document-manager、screenshots/chat、screenshots/landing、screenshots/screens）、components は部品のストーリー
function targetsOf(options) {
  return options.only ? [options.only] : ["playground", "components"];
}

function portEnv(offset) {
  const read = (name, fallback) => String((Number(process.env[name]) || fallback) + offset);
  return {
    PW_PLAYGROUND_PORT: read("PW_PLAYGROUND_PORT", 5174),
    PW_CHAT_PORT: read("PW_CHAT_PORT", 5175),
    PW_LANDING_PORT: read("PW_LANDING_PORT", 5176),
    PW_SCREENS_PORT: read("PW_SCREENS_PORT", 5177),
    PW_STORYBOOK_PORT: read("PW_STORYBOOK_PORT", 6007),
  };
}

// cwd の screenshots/ に、targets の画像を撮る
function shoot(side, cwd, offset, options, logDir) {
  const env = portEnv(offset);
  for (const target of targetsOf(options)) {
    const script = target === "playground" ? "screenshot" : "screenshot:components";
    const args = [script];
    // --grep は、部品のストーリーの title で絞る。見本のページは、--only playground のときだけ効かせる
    if (options.grep && (target === "components" || options.only === "playground")) args.push("--grep", options.grep);
    run(`${side}：pnpm ${args.join(" ")}`, "pnpm", args, { cwd, env, log: join(logDir, `${side}-${target}.log`) });
  }
}

// dir の下の png を、dir からの相対パス（/ 区切り）で集める。since より前に書かれたものは、前の実行の取り残しとして除く
function collect(dir, since = 0) {
  const found = new Map();
  const walk = current => {
    if (!existsSync(current)) return;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".png") && statSync(path).mtimeMs >= since) {
        found.set(relative(dir, path).split(sep).join("/"), path);
      }
    }
  };
  walk(dir);
  return found;
}

// ---------- PNG（Playwright が書く 8bit の RGB / RGBA だけを読む） ----------

function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error("PNG ではない");
  let width = 0;
  let height = 0;
  let channels = 0;
  const data = [];
  for (let offset = 8; offset < buffer.length; ) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("latin1", offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const [depth, colorType, , , interlace] = body.subarray(8, 13);
      if (depth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
        throw new Error(`読めない PNG の形（深さ ${depth}、色 ${colorType}、インターレース ${interlace}）`);
      }
      channels = colorType === 6 ? 4 : 3;
    } else if (type === "IDAT") data.push(body);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * 4, 255);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let add = 0;
      if (filter === 1) add = a;
      else if (filter === 2) add = b;
      else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[x] = (line[x] + add) & 255;
    }
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < channels; k++) pixels[(y * width + x) * 4 + k] = line[x * channels + k];
    }
    prev = line;
  }
  return { width, height, pixels };
}

function encodePng({ width, height, pixels }) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, "latin1");
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
    return Buffer.concat([head, body, tail]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- 比べる ----------

// pixelmatch と同じ、YIQ の色空間での距離（白の上に重ねた色で測る）
function colorDelta(a, ia, b, ib) {
  const blend = (value, alpha) => 255 + (value - 255) * alpha;
  const alphaA = a[ia + 3] / 255;
  const alphaB = b[ib + 3] / 255;
  const r = blend(a[ia], alphaA) - blend(b[ib], alphaB);
  const g = blend(a[ia + 1], alphaA) - blend(b[ib + 1], alphaB);
  const bl = blend(a[ia + 2], alphaA) - blend(b[ib + 2], alphaB);
  const y = r * 0.29889531 + g * 0.58662247 + bl * 0.11448223;
  const i = r * 0.59597799 - g * 0.2741761 - bl * 0.32180189;
  const q = r * 0.21147017 - g * 0.52261711 + bl * 0.31114694;
  return 0.5053 * y * y + 0.299 * i * i + 0.1957 * q * q;
}

// 前と後の PNG を比べる。違うピクセルの数と、差分の画像を返す。大きさが違うときは、はみ出した所も違いに数える
function compare(beforeFile, afterFile) {
  const beforeBytes = readFileSync(beforeFile);
  const afterBytes = readFileSync(afterFile);
  if (beforeBytes.equals(afterBytes)) return { diffPixels: 0, total: 1, ratio: 0, resized: false };
  const before = decodePng(beforeBytes);
  const after = decodePng(afterBytes);
  const width = Math.max(before.width, after.width);
  const height = Math.max(before.height, after.height);
  const resized = before.width !== after.width || before.height !== after.height;
  const maxDelta = 35215 * PIXEL_THRESHOLD * PIXEL_THRESHOLD;
  const diff = Buffer.alloc(width * height * 4);
  let diffPixels = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4;
      const inBefore = x < before.width && y < before.height;
      const inAfter = x < after.width && y < after.height;
      let different = !inBefore || !inAfter;
      if (!different) {
        const ib = (y * before.width + x) * 4;
        const ia = (y * after.width + x) * 4;
        different = colorDelta(before.pixels, ib, after.pixels, ia) > maxDelta;
      }
      if (different) {
        diffPixels++;
        diff.set([255, 0, 0, 255], out);
      } else {
        // 同じ所は、後の画像を薄くして見せる
        const base = (y * after.width + x) * 4;
        const gray = 255 - (255 - (after.pixels[base] * 0.3 + after.pixels[base + 1] * 0.59 + after.pixels[base + 2] * 0.11)) * 0.25;
        diff.set([gray, gray, gray, 255], out);
      }
    }
  }
  const total = width * height;
  return { diffPixels, total, ratio: diffPixels / total, resized, diffImage: { width, height, pixels: diff } };
}

// ---------- 報告 ----------

// 画像の相対パスから、画面（playground）か部品（components）と、見出しの単位を決める
function groupOf(path) {
  const parts = path.split("/");
  if (parts[0] === "components") {
    // ストーリーの id は <title を小文字にして - でつないだもの>--<名前>-<モード>。-- の前を部品とする
    const component = parts[1].split("--")[0];
    return { kind: "components", key: component };
  }
  // playground：<見本>/<幅>/<画面>-<モード>.png
  return { kind: "playground", key: parts.slice(0, parts.length - 1).join("/") };
}

const escapeHtml = text => text.replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

function summarize(results, meta) {
  const lines = [];
  const { changed, added, removed, same } = results;
  lines.push("## 見た目の差分", "");
  lines.push(`基準：\`${meta.baseRef}\`（${meta.baseSha.slice(0, 7)}）。範囲：${meta.scope}。同じ環境で撮った前と後を比べている。`);
  lines.push("");
  if (changed.length + added.length + removed.length === 0) {
    lines.push(`見た目の差分はない（${same} 枚を比べた）。`);
    return lines.join("\n") + "\n";
  }
  lines.push(`| 変わった | 増えた | 減った | 同じ |`, `| --- | --- | --- | --- |`, `| ${changed.length} | ${added.length} | ${removed.length} | ${same} |`, "");
  const section = (title, items, format) => {
    if (items.length === 0) return;
    lines.push(`### ${title}（${items.length} 枚）`, "");
    const groups = new Map();
    for (const item of items) {
      const { kind, key } = groupOf(item.path);
      const name = `${kind === "components" ? "部品" : "画面"}：${key}`;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(item);
    }
    let shown = 0;
    for (const [name, group] of groups) {
      // 上限まで載せたら、残りの見出しは出さない（空の見出しだけが並ばないように）
      if (shown >= LIST_LIMIT) break;
      lines.push(`- **${name}**（${group.length} 枚）`);
      for (const item of group) {
        if (shown >= LIST_LIMIT) break;
        lines.push(`  - \`${item.path.split("/").slice(kindDepth(item.path)).join("/")}\`${format(item)}`);
        shown++;
      }
    }
    if (items.length > shown) lines.push(`- ほか ${items.length - shown} 枚（全部は、成果物の index.html を見る）`);
    lines.push("");
  };
  section("変わった画像", changed, item => `：${item.diffPixels.toLocaleString("en-US")} px（${(item.ratio * 100).toFixed(2)}%）${item.resized ? "、大きさも変わった" : ""}`);
  section("増えた画像", added, () => "");
  section("減った画像", removed, () => "");
  lines.push("前・後・差分の画像は、成果物（visual-report）の index.html で見られる。違いがあっても、このチェックは PR を止めない。", "");
  return lines.join("\n");
}

// 一覧で見せるときに、パスから外す先頭の階層の数（components/ と、playground の <見本>/<幅>/ は見出しで分かる）
function kindDepth(path) {
  return path.startsWith("components/") ? 1 : path.split("/").length - 1;
}

function renderHtml(results, meta) {
  const card = (item, kinds) => {
    const images = kinds
      .map(kind => `<figure><figcaption>${{ before: "前", after: "後", diff: "差分" }[kind]}</figcaption><a href="${kind}/${encodeURI(item.path)}"><img loading="lazy" src="${kind}/${encodeURI(item.path)}" alt=""></a></figure>`)
      .join("");
    const note = item.diffPixels === undefined ? "" : ` <small>${item.diffPixels.toLocaleString("en-US")} px（${(item.ratio * 100).toFixed(2)}%）</small>`;
    return `<section><h3>${escapeHtml(item.path)}${note}</h3><div class="row">${images}</div></section>`;
  };
  const block = (title, items, kinds) =>
    items.length ? `<h2>${title}（${items.length} 枚）</h2>${items.map(item => card(item, kinds)).join("")}` : "";
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>見た目の差分</title>
<style>
body{font-family:system-ui,sans-serif;margin:0 auto;max-width:1400px;padding:16px;background:#fff;color:#111}
@media (prefers-color-scheme:dark){body{background:#111;color:#eee}}
h1{font-size:1.4rem}h2{margin-top:2rem;font-size:1.2rem}h3{font-size:.95rem;font-weight:600;word-break:break-all}small{font-weight:400}
.row{display:flex;gap:12px;flex-wrap:wrap}figure{margin:0;flex:1 1 280px;min-width:0}figcaption{font-size:.85rem;margin-bottom:4px}
img{max-width:100%;height:auto;border:1px solid #8888}
</style></head><body>
<h1>見た目の差分</h1>
<p>基準：${escapeHtml(meta.baseRef)}（${meta.baseSha.slice(0, 7)}）。範囲：${escapeHtml(meta.scope)}。変わった ${results.changed.length} 枚、増えた ${results.added.length} 枚、減った ${results.removed.length} 枚、同じ ${results.same} 枚。</p>
${block("変わった画像", results.changed, ["before", "after", "diff"])}
${block("増えた画像", results.added, ["after"])}
${block("減った画像", results.removed, ["before"])}
</body></html>
`;
}

// ---------- 本体 ----------

const options = parseArgs(process.argv.slice(2));

// 出力先を空にする。この検査が作ったディレクトリ（印のファイルがある）か、空か、ないときだけ消す。
// --out に . や .. や screenshots を渡して、リポジトリや撮った画像を消さないため
const OUT_MARKER = ".check-visual";
// 撮り始める前に、出力先を調べる（遅い処理の後で止めないため）
function checkOut(out) {
  if (!existsSync(out)) return;
  if (!statSync(out).isDirectory()) fail(`--out ${out} はディレクトリでない`);
  if (readdirSync(out).length > 0 && !existsSync(join(out, OUT_MARKER))) {
    fail(`--out ${out} は、中身があり、この検査が作ったディレクトリでもないので、消さない（空のディレクトリか、まだないパスを渡す）`);
  }
}
function prepareOut(out) {
  checkOut(out);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, OUT_MARKER), "pnpm check:visual が作った。次の実行で消して、作り直す\n");
}

checkOut(options.out);

const baseRef = options.base ?? (git(["rev-parse", "--verify", "--quiet", "origin/main^{commit}"]) ? "origin/main" : "main");
const baseSha = git(["rev-parse", "--verify", `${baseRef}^{commit}`]);
if (!baseSha) fail(`基準の ref ${baseRef} が見つからない（CI では fetch-depth: 0 で取る。--base <ref> で変えられる）`);

const work = mkdtempSync(join(tmpdir(), "plain-ui-visual-"));
const baseTree = join(work, "base");
let treeAdded = false;

// 一時の worktree を片づける（途中で止めたときも）
function cleanup() {
  if (treeAdded) {
    git(["worktree", "remove", "--force", baseTree]);
    git(["worktree", "prune"]);
    treeAdded = false;
  }
  if (!options.keep) rmSync(work, { recursive: true, force: true });
  else console.log(`作業ディレクトリを残した：${work}`);
}
// 長い処理は spawnSync で動かすので、この処理は、子の処理が終わるまで走らない。
// Ctrl-C は、子にも届くので片づくが、kill <pid> でこの処理だけに送ると、子が終わるまで片づかない
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    cleanup();
    process.exit(130);
  });
}

let results;
const scope = `${targetsOf(options).map(target => (target === "playground" ? "見本のページ" : "部品")).join("と")}${options.grep ? `（--grep "${options.grep}"）` : ""}`;
try {
  console.log(`基準：${baseRef}（${baseSha.slice(0, 7)}）、範囲：${scope}`);
  console.log("前（基準）の画像を撮る");
  if (git(["worktree", "add", "--detach", baseTree, baseSha]) === undefined) throw new Error("基準の worktree を作れなかった");
  treeAdded = true;
  run("前：pnpm install", "pnpm", ["install", "--frozen-lockfile"], { cwd: baseTree, log: join(work, "base-install.log") });
  shoot("前", baseTree, 10, options, work);

  console.log("後（今の作業ツリー）の画像を撮る");
  const since = Date.now() - 1000;
  shoot("後", root, 0, options, work);

  console.log("比べる");
  const before = collect(join(baseTree, "screenshots"));
  const after = collect(join(root, "screenshots"), since);
  prepareOut(options.out);
  const put = (kind, path, source) => {
    const target = join(options.out, kind, ...path.split("/"));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
  };

  results = { changed: [], added: [], removed: [], same: 0 };
  for (const [path, file] of [...after].sort(([a], [b]) => a.localeCompare(b))) {
    if (!before.has(path)) {
      results.added.push({ path });
      put("after", path, file);
      continue;
    }
    const outcome = compare(before.get(path), file);
    if (outcome.diffPixels === 0 || (outcome.ratio <= MAX_DIFF_RATIO && !outcome.resized)) {
      results.same++;
      continue;
    }
    results.changed.push({ path, diffPixels: outcome.diffPixels, ratio: outcome.ratio, resized: outcome.resized });
    put("before", path, before.get(path));
    put("after", path, file);
    const diffTarget = join(options.out, "diff", ...path.split("/"));
    mkdirSync(dirname(diffTarget), { recursive: true });
    writeFileSync(diffTarget, encodePng(outcome.diffImage));
  }
  for (const [path, file] of [...before].sort(([a], [b]) => a.localeCompare(b))) {
    if (after.has(path)) continue;
    results.removed.push({ path });
    put("before", path, file);
  }

  const meta = { baseRef, baseSha, scope };
  const summary = summarize(results, meta);
  writeFileSync(join(options.out, "summary.md"), summary);
  writeFileSync(join(options.out, "index.html"), renderHtml(results, meta));
  writeFileSync(join(options.out, "result.json"), JSON.stringify({ ...meta, ...results, thresholds: { pixel: PIXEL_THRESHOLD, ratio: MAX_DIFF_RATIO } }, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);

  console.log("");
  console.log(`変わった ${results.changed.length} 枚、増えた ${results.added.length} 枚、減った ${results.removed.length} 枚、同じ ${results.same} 枚`);
  for (const item of results.changed.slice(0, 20)) console.log(`  変わった：${item.path}（${item.diffPixels} px、${(item.ratio * 100).toFixed(3)}%）`);
  for (const item of results.added.slice(0, 20)) console.log(`  増えた：${item.path}`);
  for (const item of results.removed.slice(0, 20)) console.log(`  減った：${item.path}`);
  console.log(`報告：${join(options.out, "index.html")}`);
} catch (error) {
  console.error(`check:visual：${error.message}`);
  cleanup();
  process.exit(2);
}
cleanup();
process.exit(!options.noFail && results.changed.length + results.added.length + results.removed.length > 0 ? 1 : 0);
