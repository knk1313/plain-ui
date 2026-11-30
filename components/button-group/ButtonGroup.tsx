import { useEffect, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export type ButtonGroupOrientation = "horizontal" | "vertical";

export interface ButtonGroupProps {
  /** 関係する Button を2つ以上並べる。補助的な操作をまとめるときは、末尾に Menu（label の文字で開く形）を置く */
  children: ReactNode;
  /** 省いたときは horizontal（横に並べる）。vertical は縦に並べ、ボタンの幅をそろえる */
  orientation?: ButtonGroupOrientation;
  /** まとまりの名前。見える見出しがなければ必ず付ける（「表示の倍率」など） */
  "aria-label"?: string;
  /** まとまりの名前を、見える見出しの id で結ぶ */
  "aria-labelledby"?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// くっつけたボタンの見た目（docs/spacing.md の「くっつけて並べる部品」）。
// 中のボタンには className を渡さず、親から子のボタンへ当てる。Menu はボタンの隣に popover の div を置くので、
// :first-child ではなく :first-of-type で、ボタンだけを数える。
// - 外側の角だけを丸め、内側の角は丸めない
// - 境目には線を1本だけ引く（後ろのボタンの前の辺にだけ付ける）
// - フォーカスの輪は、隣のボタンに隠れないように、ボタンの内側に描く
// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const orientations: Record<ButtonGroupOrientation, string> = {
  horizontal:
    "inline-flex [&>button:not(:first-of-type)]:rounded-s-none [&>button:not(:last-of-type)]:rounded-e-none [&>button:not(:first-of-type)]:border-s",
  vertical:
    "inline-flex flex-col [&>button:not(:first-of-type)]:rounded-t-none [&>button:not(:last-of-type)]:rounded-b-none [&>button:not(:first-of-type)]:border-t",
};

// 関係する複数のボタンを、すき間なくくっつけて1つのまとまりとして並べる。role="group" と名前で、まとまりを読み上げに伝える
export function ButtonGroup({ children, orientation = "horizontal", className, ...props }: ButtonGroupProps) {
  // 名前のないまとまりを、描くたびではなく1回だけ知らせる
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("ButtonGroup: まとまりの名前を aria-label か aria-labelledby で付ける");
  }, [unlabeled]);

  return (
    <div role="group" {...props} className={cn(orientations[orientation], "[&>button]:ring-inset", className)}>
      {children}
    </div>
  );
}
