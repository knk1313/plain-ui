import { Children, cloneElement, forwardRef, isValidElement, version, type ReactElement, type Ref } from "react";
import { cn } from "./cn.js";

// asChild を持つ部品が、自分の要素の代わりに、使う側の子要素1つへ props を渡すための部品。
// ルーターのリンク（Next.js の Link など）に、部品の見た目と振る舞いを付けるときに使う。
// 依存パッケージを増やさないため、Radix UI の Slot と同じ考え方の最小の形を自作する（#50）。
//
// 渡し方：
// - className：部品のクラスと子要素のクラスをつなぐ
// - style：つなぐ。同じ性質は子要素の値を使う
// - on で始まる関数：子要素の関数を先に呼び、次に部品の関数を呼ぶ
// - ref：部品に渡された ref と子要素の ref の両方に、同じ要素を渡す
// - そのほかの props：子要素に同じ名前があれば、子要素の値を使う

export interface SlotProps {
  /** props を受け取る要素。1つだけ渡す */
  children: ReactElement;
  [key: string]: unknown;
}

type AnyProps = Record<string, unknown>;

// React 19 は ref を props に置き、React 18 は要素に置く
const refInProps = Number(version.split(".")[0]) >= 19;

function getElementRef(element: ReactElement): Ref<unknown> | undefined {
  if (refInProps) return (element.props as { ref?: Ref<unknown> }).ref;
  return (element as unknown as { ref?: Ref<unknown> }).ref ?? undefined;
}

function setRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

// ref を1つにまとめる。どちらかが無ければ、もう一方をそのまま返す
export function composeRefs<T>(...refs: Array<Ref<T> | undefined>): Ref<T> | undefined {
  const defined = refs.filter(Boolean);
  if (defined.length <= 1) return defined[0];
  return (value: T | null) => {
    for (const ref of defined) setRef(ref, value);
  };
}

function mergeProps(slotProps: AnyProps, childProps: AnyProps): AnyProps {
  const merged: AnyProps = { ...slotProps, ...childProps };
  for (const key of Object.keys(slotProps)) {
    const slotValue = slotProps[key];
    const childValue = childProps[key];
    if (key === "className") {
      merged[key] = cn(slotValue as string | undefined, childValue as string | undefined) || undefined;
    } else if (key === "style") {
      merged[key] = { ...(slotValue as object), ...(childValue as object) };
    } else if (/^on[A-Z]/.test(key) && typeof slotValue === "function" && typeof childValue === "function") {
      merged[key] = (...args: unknown[]) => {
        childValue(...args);
        slotValue(...args);
      };
    }
  }
  return merged;
}

export const Slot = forwardRef<unknown, SlotProps>(function Slot({ children, ...slotProps }, forwardedRef) {
  const child = Children.only(children);
  if (!isValidElement(child)) return null;
  const props = mergeProps(slotProps, child.props as AnyProps);
  const ref = composeRefs(forwardedRef, getElementRef(child));
  return cloneElement(child, ref ? { ...props, ref } : props);
});
