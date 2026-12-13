"use client";

import { useEffect, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

export type ButtonGroupOrientation = "horizontal" | "vertical";

export interface ButtonGroupProps {
  /**
   * 関係する Button を2つ以上並べる。ページを移動する操作は LinkButton で並べてよい。
   * アイコンだけのボタンは、Tooltip で包んで名前を見せてよい。補助的な操作をまとめるときは、末尾に Menu（label の文字で開く形）を置く
   */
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

// くっつけたボタンの見た目（docs/spacing/placement.md の「くっつけて並べる部品」）。
// 中のボタンには className を渡さず、親から直下のボタン（Button の button と LinkButton の a）へ当てる。
// Menu はボタンの隣に popover の div を、Tooltip はボタンの隣に popover の span を置くので、
// :first-child、:last-child、:first-of-type では数えない。
// - 先頭のボタンは、いつも直下の最初の子（popover は、開くボタンの後ろに置かれる）。それ以外の前の角を丸めない
// - 後ろにボタンが続くボタン（:has(~ ...)）の後ろの角を丸めない。button と a が混ざっても、まとめて数える
// - 境目には線を1本だけ引く（先頭でないボタンの前の辺にだけ付ける）
// - フォーカスの輪は、隣のボタンに隠れないように、ボタンの内側に描く
// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const orientations: Record<ButtonGroupOrientation, string> = {
  horizontal:
    "inline-flex [&>:is(button,a):not(:first-child)]:rounded-s-none [&>:is(button,a):has(~:is(button,a))]:rounded-e-none [&>:is(button,a):not(:first-child)]:border-s",
  vertical:
    "inline-flex flex-col [&>:is(button,a):not(:first-child)]:rounded-t-none [&>:is(button,a):has(~:is(button,a))]:rounded-b-none [&>:is(button,a):not(:first-child)]:border-t",
};

// 関係する複数のボタンを、すき間なくくっつけて1つのまとまりとして並べる。role="group" と名前で、まとまりを読み上げに伝える
export function ButtonGroup({ children, orientation = "horizontal", className, ...props }: ButtonGroupProps) {
  // 名前のないまとまりを、描くたびではなく1回だけ知らせる
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("ButtonGroup: まとまりの名前を aria-label か aria-labelledby で付ける");
  }, [unlabeled]);

  return (
    <div role="group" {...props} className={cn(orientations[orientation], "[&>:is(button,a)]:ring-inset", className)}>
      {children}
    </div>
  );
}
