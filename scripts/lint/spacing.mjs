// 余白と角の丸みの決まり（docs/spacing/scale.md、docs/spacing/radius.md）。
// 調べるのは、画面を描くコードのすべて（部品、ストーリー、見本のページ）のクラス。
// CSS のファイル（sets.css）は、Tailwind と tokens.css を読み込むだけで余白も角の丸みも書かないので、見ない。
//
// SPACING-002（子要素に余白を配って間隔を作らない）は登録しない。fieldset の legend の下の余白（親の space-y が効かない）、
// 条件で出し入れする要素の上の余白、空の読み上げの領域に高さを出さない FieldError の *:mt-2 のように、
// 子の mt-* と mb-* には決まりに沿った使い方が多く、クラスだけでは「間隔を作るために配った」かを見分けられないため。

import { classes, sets, splitClass } from "./shared.mjs";

// 余白と間隔のクラス。長い名前を先に並べ、gap-x-4 を gap の x-4 と読まないようにする
const spacingRe = /^(gap-x|gap-y|gap|space-x|space-y|px|py|pt|pb|pl|pr|ps|pe|p|mx|my|mt|mb|ml|mr|ms|me|m)-(.+)$/;
// 5段階（docs/spacing/scale.md の表）。0 は余白を消すだけ、auto は余白の量ではなく寄せ方なので、段階の外に数えない
const steps = new Set(["1", "2", "4", "6", "8", "0"]);

function* spacingClasses() {
  for (const file of sets.code) {
    for (const { token, line } of classes(file)) {
      const c = splitClass(token);
      const m = c.utility.match(spacingRe);
      // 値のない gap- は、テンプレートの `gap-${i}` の残り（key の文字列）で、クラスではない
      if (!m || !m[2]) continue;
      yield { file, line, token, kind: m[1], value: m[2], negative: c.negative };
    }
  }
}

export const rules = [
  {
    // 段階の外の値：任意値、5段階の間の値（3、5、0.5 など）、32pxを超える値（12、16 など）、px（1px）。
    // 例外：画面の端のセーフエリアの余白（env(safe-area-inset-*)）を含む任意値（docs/spacing/scale.md）。
    // 負の余白は SPACING-003 で見るので、ここでは数えない（同じクラスを2つの決まりで重ねて出さない）
    id: "SPACING-001",
    check: () =>
      [...spacingClasses()]
        .filter(({ kind, value, negative }) => {
          if (negative || /^\[(-|calc\(-)/.test(value)) return false;
          if (steps.has(value)) return false;
          if (value === "auto" && kind.startsWith("m")) return false;
          if (value === "reverse" && kind.startsWith("space-")) return false;
          if (/^\[.*env\(safe-area-inset-[a-z]+\).*\]$/.test(value)) return false;
          return true;
        })
        .map(({ file, line, token }) => ({ file, line, detail: `${token}（余白と間隔は 1、2、4、6、8 の5段階から選ぶ）` })),
  },
  {
    // 負の余白：-mt-2 のような負の margin と space-*、mt-[-4px] のような負の任意値。
    // 見えない押せる範囲を広げる after:-inset-* は余白ではないので、対象にしない
    id: "SPACING-003",
    check: () =>
      [...spacingClasses()]
        .filter(({ kind, value, negative }) => (kind.startsWith("m") || kind.startsWith("space-")) && (negative || /^\[(-|calc\(-)/.test(value)))
        .map(({ file, line, token }) => ({ file, line, detail: `${token}（負の余白でずれを直さず、ずれの元の余白を直す）` })),
  },
  {
    // 角の丸み：rounded-lg、rounded-md、rounded-sm、rounded-full と、丸めない rounded-none だけを使う。
    // rounded-t-md、rounded-s-none のような辺と角の指定も、同じ値だけを使う（くっつけて並べる部品は docs/spacing/placement.md）。
    // 値のない rounded（4px）、rounded-xs、rounded-xl 以上、任意値は段階の外
    id: "SPACING-004",
    check: () =>
      sets.code.flatMap(file =>
        classes(file, { bare: true })
          .filter(({ token }) => {
            const m = splitClass(token).utility.match(/^rounded(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(?:-(.+))?$/);
            return m && !["lg", "md", "sm", "full", "none"].includes(m[1]);
          })
          .map(({ token, line }) => ({ file, line, detail: `${token}（角の丸みは rounded-lg、rounded-md、rounded-sm、rounded-full から選ぶ）` })),
      ),
  },
];
