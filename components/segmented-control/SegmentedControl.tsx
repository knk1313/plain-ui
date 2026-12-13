"use client";

import { Children, createContext, useContext, useEffect, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { Tooltip } from "../tooltip/Tooltip.js";

// セグメントコントロール。同じデータの見せ方（表と一覧など）を、2〜5個の選択肢から1つ選んで切り替える。
// WAI-ARIAのRadio Groupのパターンに合わせ、ネイティブの <input type="radio"> で作る。
// 矢印キーでの移動と選択、Tabキーで止まるのが選択中の選択肢だけになることは、ブラウザに任せる

interface SegmentedControlContextValue {
  name: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const SegmentedControlContext = createContext<SegmentedControlContextValue | null>(null);

export interface SegmentedControlProps {
  /** 選択中の Segment の value */
  value: string;
  /** Segment を選んだとき（押したとき、矢印キーで移ったとき）に、その value で呼ぶ */
  onChange: (value: string) => void;
  /** 選択肢の並びの名前（「表示の形式」）。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** すべての Segment を押せなくする */
  disabled?: boolean;
  /** Segment を2〜5個並べる */
  children: ReactNode;
  /** 外側の配置（余白）だけに使う */
  className?: string;
}

export function SegmentedControl({ value, onChange, disabled, children, className, ...props }: SegmentedControlProps) {
  // 同じ画面に2つ置いても、矢印キーで移る範囲が混ざらないように、グループごとに name を分ける
  const name = useId();
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  const count = Children.toArray(children).length;
  // 描くたびではなく、名前がない・数が2〜5個から外れたときに1回だけ知らせる
  useEffect(() => {
    if (unlabeled) console.warn("SegmentedControl: aria-label か aria-labelledby で、選択肢の並びの名前を付ける");
  }, [unlabeled]);
  useEffect(() => {
    if (count < 2 || count > 5) console.warn(`SegmentedControl: 選択肢は2〜5個にする（今は${count}個）。6個以上は Select を使う`);
  }, [count]);

  return (
    <SegmentedControlContext.Provider value={{ name, value, onChange, disabled }}>
      {/* 枠（p-1、4px）と選択肢の見た目の高さ（h-9、36px）で、全体を44pxにする */}
      <div role="radiogroup" className={cn("inline-flex max-w-full rounded-md bg-secondary p-1", className)} {...props}>
        {children}
      </div>
    </SegmentedControlContext.Provider>
  );
}

export interface SegmentProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "name" | "value" | "checked" | "defaultChecked" | "onChange" | "children" | "className"> {
  /** 選択肢を見分ける値。グループの中で重ならない文字列にする */
  value: string;
  /** 選択肢の文言。省くときは、aria-label で名前を必ず付ける（アイコンだけの選択肢） */
  children?: ReactNode;
  /** 文言の前に置くアイコン。色は選択の状態に合わせて部品が付けるので、大きさ（size-4）だけを指定し、aria-hidden を付ける */
  icon?: ReactNode;
}

// 選択は、面（primary）と文字の色で示す。文字の太さと余白は変えず、選んでも幅を変えない（docs/interaction/states.md の INTERACTION-014、INTERACTION-015）
export function Segment({ value, children, icon, disabled, ...props }: SegmentProps) {
  const group = useContext(SegmentedControlContext);
  if (!group) throw new Error("Segment: SegmentedControl の中に置く");
  const selected = group.value === value;
  const iconOnly = children == null;
  const unlabeled = iconOnly && !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("Segment: 文言を省くアイコンだけの選択肢には、aria-label で名前を付ける");
  }, [unlabeled]);

  const input = (
    <input
      type="radio"
      name={group.name}
      value={value}
      checked={selected}
      disabled={group.disabled || disabled}
      onChange={() => group.onChange(value)}
      className="absolute inset-x-0 -inset-y-1 m-0 cursor-pointer appearance-none outline-none disabled:cursor-not-allowed"
      {...props}
    />
  );

  return (
    <label
      className={cn(
        "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm leading-none font-medium",
        "has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:cursor-not-allowed has-disabled:opacity-50",
        // アイコンだけの選択肢は、名前のツールチップ（Tooltip）を label の中に置く。label の文字の太さと行の高さを受け継がないように戻す
        iconOnly ? "w-11 [&_[role=tooltip]]:font-normal [&_[role=tooltip]]:[--tw-leading:initial]" : "min-w-11 px-4",
        selected ? "bg-primary text-primary-foreground" : "text-secondary-foreground has-enabled:hover:bg-muted",
      )}
    >
      {/* 押せる範囲：透明な input を、見た目の高さ（36px）から上下に4pxずつ広げ、44pxにする（docs/layout/hit-area.md の押せる範囲）。
          アイコンだけの選択肢は、aria-label の名前を Tooltip で目にも見せる。マウスもフォーカスも input が受けるので、input を包む */}
      {iconOnly && props["aria-label"] ? <Tooltip content={props["aria-label"]}>{input}</Tooltip> : input}
      {icon && <span className={cn("flex shrink-0", selected ? "text-primary-icon" : "text-secondary-icon")}>{icon}</span>}
      {!iconOnly && <span className="text-trim">{children}</span>}
    </label>
  );
}
