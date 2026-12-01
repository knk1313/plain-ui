// 依存パッケージの決まり（package.json の dependencies、devDependencies、peerDependencies）。
// 入れてはいけないパッケージの名前を、決まりの本文の NG の例と、同じ役目でよく使われるものから並べる。
// 新しい名前に気づいたら、ここに足す

import { allDependencies, root } from "./shared.mjs";
import { join } from "node:path";

const pkgPath = join(root, "package.json");
const names = Object.keys(allDependencies);
const banned = (id, patterns, why) => ({
  id,
  check: () =>
    names
      .filter(name => patterns.some(p => (p instanceof RegExp ? p.test(name) : name === p)))
      .map(name => ({ file: pkgPath, detail: `${name}（${why}）` })),
});

export const rules = [
  // ESLint の本体、パーサー、プラグイン、設定の集まり。plain-ui の中のリントの作り方の決まりなので、使う側では調べない（internal）
  { ...banned("RULES-004", ["eslint", /^@eslint\//, /^@typescript-eslint\//, /^eslint-(plugin|config)-/, /^@[^/]+\/eslint-(plugin|config)(-|$)/], "リントは scripts/ のスクリプトで作る"), internal: true },
  // グラフを描くライブラリ
  banned(
    "CHART-001",
    ["recharts", "chart.js", "react-chartjs-2", "echarts", "echarts-for-react", "highcharts", "highcharts-react-official", "apexcharts", "react-apexcharts", "victory", "plotly.js", "react-plotly.js", "d3", /^d3-/, /^@nivo\//, /^@visx\//, /^@tremor\//, /^@mui\/x-charts/],
    "グラフは components/chart/ の部品で SVG を描く",
  ),
  // フォーカスとキーボードの操作を持つ、ヘッドレスの部品のライブラリ
  banned(
    "COMPONENTS-021",
    [/^@radix-ui\//, "radix-ui", /^@base-ui-components\//, /^@base-ui\//, /^@headlessui\//, "react-aria", "react-aria-components", /^@react-aria\//, /^@ariakit\//, "ariakit", /^@reach\//, "downshift", /^@ark-ui\//, /^@zag-js\//, "focus-trap", "focus-trap-react", "react-focus-lock"],
    "ネイティブの機能に、足りない分の自作を足す",
  ),
];
