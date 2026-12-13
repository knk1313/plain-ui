"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

// 長いフォームを手順（ステップ）に分けるときの、手順の表示（docs/form/long-forms.md の「手順に分ける」）。
// 持つのは、手順の名前の一覧、今の手順の示し方、今の手順の見出し、手順を移ったときのフォーカスだけ。
// 入力の値、手順ごとの確かめ方、次の手順へ進むかどうか、進む・戻る・送信のボタンは、使う側が持つ

export type FormStepsLevel = 2 | 3;

// 見出しの大きさは、docs/typography.md のサイズの表の h2 と h3 に合わせる
const headingStyle: Record<FormStepsLevel, string> = {
  2: "text-xl font-semibold leading-normal text-foreground",
  3: "text-lg font-medium leading-normal text-foreground",
};

export interface FormStepsProps {
  /** 手順の名前を、通る順に並べる（「共有する相手」「共有の範囲」「確認」）。2つ以上渡す */
  steps: string[];
  /** 今の手順。steps の中の位置で、0から数える。範囲の外の値は、最初か最後の手順に寄せる */
  current: number;
  /**
   * 今の手順の見出しの階層。ページの見出しに続けて、内容の構造で選ぶ（A11Y-001）。
   * ページの h1 の下に置くなら 2、ダイアログ（タイトルが h2）の中に置くなら 3。省いたときは 2
   */
  level?: FormStepsLevel;
  /** 今の手順の入力欄と、進む・戻る・送信のボタン */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function FormSteps({ steps, current, level = 2, children, className }: FormStepsProps) {
  const index = Math.min(Math.max(current, 0), steps.length - 1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownIndex = useRef(index);

  // 手順を移ったら、新しい手順の見出しへフォーカスを移す（FORM-016）。
  // 最初に描いたときは移さない。ページを開いた直後に、フォーカスを勝手に動かさないため
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    headingRef.current?.focus();
  }, [index]);

  const Heading = level === 3 ? "h3" : "h2";
  return (
    <div className={cn("space-y-6", className)}>
      {/* 今の手順は、色だけでなく、aria-current="step"、文字の太さ、番号の塗り、名前の後ろの「（今の手順）」と見出しの「手順2/3」の文字で示す（COMPONENTS-048）。
          狭い幅では、手順の名前を折り返して並べる */}
      <ol aria-label="手順" className="flex flex-wrap gap-x-6 gap-y-2">
        {steps.map((name, i) => {
          const isCurrent = i === index;
          return (
            <li key={i} aria-current={isCurrent ? "step" : undefined} className="flex items-center gap-2 text-sm leading-tight">
              {/* 番号は見た目の手がかり。読み上げでは、一覧の何番目かが伝わるので読ませない */}
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border text-sm leading-none tabular-nums",
                  isCurrent ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className={isCurrent ? "font-medium text-foreground" : "text-muted-foreground"}>
                {name}
                {/* 一覧の中でも、今の手順を文字で示す。読み上げでは aria-current="step" で伝わるので、重ねて読ませない */}
                {isCurrent && (
                  <span aria-hidden="true" className="font-normal text-muted-foreground">
                    （今の手順）
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
      {/* フォーカスを移す先なので tabIndex={-1} を付ける。Tabキーでは止まらず、プログラムで移したときだけ止まるので、輪は描かない */}
      <Heading ref={headingRef} tabIndex={-1} className={cn(headingStyle[level], "outline-none")}>
        手順{index + 1}/{steps.length}：{steps[index]}
      </Heading>
      <div>{children}</div>
    </div>
  );
}
