import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// 部品のディレクトリ（components/<部品>/）の構成を確かめる。
// 部品を足したのに、書き出し、ストーリー、テスト、ドキュメントのどれかが抜けているときに、
// どの部品の何が足りないかを日本語で出す。このファイルの位置から、リポジトリのルートを決めて読む
// （どこからテストを動かしても、同じように読めるように）

// このファイル（components/structure.test.tsx）から、2つ上がリポジトリのルート
const root = join(fileURLToPath(import.meta.url), "..", "..");
const components = join(root, "components");
const docs = join(root, "docs");

const names = readdirSync(components, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
  .sort();

const toPascal = (name: string) =>
  name
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");

// 例外。理由を必ず書く。部品が増えても、ここは増やさず、構成を直す
// 本体のファイルが <Pascal>.tsx でない部品。値は本体のファイル名（null は、本体を持たない共通の道具だけの置き場）
const mainFiles: Record<string, string | null> = {
  // フックの部品。部品ではなくフックだが、components/ から配る（docs/components.md）
  "unsaved-changes": "useUnsavedChanges.tsx",
  // グラフの部品で共通の枠、軸、凡例など。書き出すのは型だけで、本体になる部品はない
  chart: null,
};

// ストーリーを持たない部品。共通の道具の置き場で、見せる部品がない
const withoutStories: Record<string, string> = {
  chart: "グラフの部品で共通の枠、軸、凡例の置き場。見せる部品は、使う側のグラフ（bar-chart など）のストーリーで見せる",
};

// 部品と同じ名前のドキュメント（docs/components/<部品>.md）を持たない部品。値は、決まりを書いている場所（docs/ からの相対）
const docsElsewhere: Record<string, string> = {
  "bar-chart": "components/chart.md",
  "line-chart": "components/chart.md",
  chart: "components/chart.md",
  breadcrumb: "navigation/location.md",
  header: "components/sidebar.md",
  card: "components.md",
  label: "components.md",
  "field-error": "components/field.md",
  "unsaved-changes": "form/unsaved-changes.md",
};

function files(name: string) {
  return readdirSync(join(components, name));
}

// 問題の一覧を、部品ごとの1行の日本語にして、空であることを確かめる
function expectNoProblems(problems: string[], hint: string) {
  expect(problems.length === 0 ? "" : `${hint}\n${problems.map(line => `  - ${line}`).join("\n")}`).toBe("");
}

describe("部品の構成", () => {
  it("部品のディレクトリが1つ以上ある", () => {
    expect(names.length).toBeGreaterThan(0);
  });

  it("どの部品にも、本体のファイルと index.ts がある", () => {
    const problems: string[] = [];
    for (const name of names) {
      const list = files(name);
      const main = name in mainFiles ? mainFiles[name] : `${toPascal(name)}.tsx`;
      if (main !== null && main !== undefined && !list.includes(main)) problems.push(`${name}：本体のファイル ${main} がない`);
      if (!list.includes("index.ts")) problems.push(`${name}：index.ts がない`);
    }
    expectNoProblems(problems, "部品の本体のファイルか index.ts が足りない。部品の作り方は docs/components.md を参照");
  });

  it("どの部品にも、ストーリーが1つ以上ある（例外は理由つきで書く）", () => {
    const problems: string[] = [];
    for (const name of names) {
      if (name in withoutStories) continue;
      if (!files(name).some(file => file.endsWith(".stories.tsx"))) problems.push(`${name}：*.stories.tsx がない`);
    }
    expectNoProblems(problems, "ストーリーのない部品がある。Storybook で確かめられるように、ストーリーを足す");
  });

  it("どの部品にも、テストが1つ以上ある", () => {
    const problems: string[] = [];
    for (const name of names) {
      if (!files(name).some(file => file.endsWith(".test.tsx"))) problems.push(`${name}：*.test.tsx がない`);
    }
    expectNoProblems(problems, "テストのない部品がある。部品の振る舞いのテストを足す");
  });

  it("どの部品も、components/index.ts から書き出している", () => {
    // コメントにした書き出しや、読むだけの import は数えない。「export … from "./<部品>/index.js"」の行だけを見る
    const exported = new Set(
      readFileSync(join(components, "index.ts"), "utf8")
        .split("\n")
        .filter(line => !line.trimStart().startsWith("//"))
        .map(line => line.match(/^\s*export\s.*from\s+"\.\/([^/"]+)\/index\.js"/)?.[1])
        .filter((name): name is string => name !== undefined),
    );
    const problems: string[] = [];
    for (const name of names) {
      if (!exported.has(name)) problems.push(`${name}：components/index.ts に ./${name}/index.js の書き出しがない`);
    }
    expectNoProblems(problems, "components/index.ts から書き出していない部品がある。使う側が @knk1313/plain-ui/components から読めない");
  });

  it("例外の一覧に、なくなった部品が残っていない", () => {
    const stale = [...Object.keys(mainFiles), ...Object.keys(withoutStories), ...Object.keys(docsElsewhere)].filter(name => !names.includes(name));
    expectNoProblems(
      stale.map(name => `${name}：components/ にない`),
      "components/structure.test.tsx の例外の一覧に、なくなった部品が残っている。一覧から外す",
    );
  });
});

describe("部品のドキュメント", () => {
  const index = readFileSync(join(docs, "components.md"), "utf8");

  it("どの部品にも、決まりを書いたドキュメントがある", () => {
    const problems: string[] = [];
    for (const name of names) {
      const path = docsElsewhere[name] ?? `components/${name}.md`;
      if (!existsSync(join(docs, path))) {
        problems.push(`${name}：docs/${path} がない`);
        continue;
      }
      // 別のドキュメントに決まりを書いている部品は、そのドキュメントが、docs/components.md の索引から結ばれている
      // （card と label は、索引の本文に書いているので、結びは要らない）。どの名前で結ぶかは、部品ごとに違うので、結びだけを見る
      if (name in docsElsewhere && path !== "components.md" && !index.includes(`(./${path})`)) {
        problems.push(`${name}：docs/components.md の索引に、./${path} へのリンクがない`);
      }
    }
    expectNoProblems(problems, "ドキュメントのない部品がある。docs/components/<部品>.md を足す（docs/components.md の「部品のドキュメントを足すとき」）");
  });

  it("部品と同じ名前のドキュメントは、docs/components.md の索引から結んである", () => {
    const problems: string[] = [];
    for (const name of names) {
      if (name in docsElsewhere) continue;
      if (!index.includes(`(./components/${name}.md)`)) problems.push(`${name}：docs/components.md に ./components/${name}.md へのリンクがない`);
    }
    expectNoProblems(problems, "索引にない部品のドキュメントがある。docs/components.md の分類の一覧に、ファイル名の順で1行足す");
  });

  it("別の場所に決まりを書く部品も、その場所を docs/components.md から結んでいる", () => {
    const problems: string[] = [];
    for (const [name, path] of Object.entries(docsElsewhere)) {
      if (path === "components.md") continue;
      // 別の部品と同じファイルを使う部品（bar-chart と chart など）も、そのファイルが索引にあればよい
      if (!index.includes(`(./${path}`)) problems.push(`${name}：docs/components.md に ./${path} へのリンクがない`);
    }
    expectNoProblems(problems, "索引から結んでいないドキュメントがある。docs/components.md の分類の一覧に足す");
  });
});

// 見た目を選ぶ表（variant と size の値ごとのクラス）の値が、すべてテストで描かれているかを確かめる（#184）。
// 部品のディレクトリの本体のファイルで、行頭に `const variants|sizes|itemVariants|surfaces: Record<…> = {` と書いた表だけを読む。
// 表の名前を変えたものや、ほかの部品の表を借りるもの（LinkButton、CloseButton は Button の表）は、ここでは見ない。
// テストに、その値の文字列（"lg"）か、オブジェクトのキー（lg:）があれば、描いたとみなす。
// 省いたときの値（size = "md"）は、props を省いたテストで描くので、本体に既定の値として書いてあれば、テストに名前がなくてもよい
const variantTables = ["variants", "sizes", "itemVariants", "surfaces"];

function tableKeys(body: string): string[] {
  return [...body.matchAll(/^\s*(?:"([^"]+)"|([A-Za-z][\w-]*))\s*:/gm)].map(match => match[1] ?? match[2]!);
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

describe("部品のテストの観点", () => {
  it("見た目を選ぶ表のどの値も、テストで描いている（docs/components.md の「部品のテストを足すとき」）", () => {
    const problems: string[] = [];
    let tables = 0;
    for (const name of names) {
      const list = files(name);
      const tests = list.filter(file => file.endsWith(".test.tsx")).map(file => readFileSync(join(components, name, file), "utf8")).join("\n");
      for (const file of list.filter(file => file.endsWith(".tsx") && !file.endsWith(".test.tsx") && !file.endsWith(".stories.tsx"))) {
        const source = readFileSync(join(components, name, file), "utf8");
        const pattern = new RegExp(`^const (${variantTables.join("|")}): Record<.*?>\\s*=\\s*\\{\\n([\\s\\S]*?)^\\};`, "gm");
        for (const [, table, body] of source.matchAll(pattern)) {
          tables++;
          const keys = tableKeys(body!);
          if (keys.length === 0) {
            problems.push(`${name}/${file}：表 ${table} の値を読めない`);
            continue;
          }
          for (const key of keys) {
            const k = escapeRegExp(key);
            const inTest = new RegExp(`["'\`]${k}["'\`]|(^|[^\\w-])${k}\\s*:`, "m").test(tests);
            const isDefault = new RegExp(`\\b\\w+\\s*=\\s*"${k}"`).test(source);
            if (!inTest && !isDefault) problems.push(`${name}/${file}：表 ${table} の ${key} を、テストで描いていない`);
          }
        }
      }
    }
    // 表を1つも読めなくなったら、読み方が古くなっている
    expect(tables).toBeGreaterThan(0);
    expectNoProblems(problems, "見た目の値の中に、テストで描いていないものがある。値ごとに、役割で見つかることを確かめるテストを足す");
  });
});
