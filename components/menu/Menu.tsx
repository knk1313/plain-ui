"use client";

import {
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type ToggleEvent,
} from "react";
import { ChevronDownIcon } from "lucide-react";
import { Button, type ButtonVariant } from "../button/Button.js";
import { Separator } from "../separator/Separator.js";
import { cn } from "../../lib/cn.js";

export interface MenuProps {
  /** 開くボタンの名前。icon を渡したときは、ボタンの aria-label になる */
  label: string;
  /** 渡すと、アイコンだけのボタン（ghost、size="icon"）で開く。行の操作のメニューに使う */
  icon?: ReactNode;
  /** MenuItem を2つ以上並べる。破壊的な項目は、MenuSeparator の後ろの末尾に置く */
  children: ReactNode;
  /** 開くボタンの外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 選べる項目。押せない項目（disabled）は、矢印キーでの移動から外す
const ITEM_SELECTOR = '[role="menuitem"]:not(:disabled)';

// anchor positioning に対応しているか。対応していなければ、開くときにボタンの位置から計算して置く
function supportsAnchorPositioning(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

// Popover API（popovertarget）で開閉し、キーボードの操作とフォーカスの戻しを自作する（docs/components.md の「メニューの作り方」）
export function Menu({ label, icon, children, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const buttonId = useId();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  // Tab キーで外へ出るときだけ閉じる。ほかの理由で外れたフォーカス（ウィンドウの切り替えなど）では閉じない
  const tabbing = useRef(false);
  // 操作が1つ以下のメニューを、開くたびではなく1回だけ知らせる
  const warned = useRef(false);

  // 開くボタンは Button の部品なので ref を受け取れない。id でたどる
  function trigger(): HTMLElement | null {
    return menuRef.current?.ownerDocument.getElementById(buttonId) ?? null;
  }

  function items(): HTMLElement[] {
    return Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);
  }

  // 閉じて、開いたボタンへフォーカスを戻す
  function closeAndReturn() {
    menuRef.current?.hidePopover();
    trigger()?.focus();
  }

  function handleBeforeToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.newState !== "open" || supportsAnchorPositioning()) return;
    // 代わりの計算：ボタンの真下に、ボタンの左端に合わせて置く（popover は position: fixed）
    const rect = trigger()?.getBoundingClientRect();
    if (!rect) return;
    e.currentTarget.style.top = `${rect.bottom}px`;
    e.currentTarget.style.left = `${rect.left}px`;
  }

  function handleToggle(e: ToggleEvent<HTMLDivElement>) {
    const isOpen = e.newState === "open";
    setOpen(isOpen);
    if (!isOpen) return;
    const list = items();
    list[0]?.focus();
    if (list.length < 2 && !warned.current) {
      warned.current = true;
      console.warn("Menu: 操作が1つ以下のメニューは作らない。直接押せるボタンを置く");
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Tab") {
      tabbing.current = true;
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeAndReturn();
      return;
    }
    const list = items();
    if (list.length === 0) return;
    const index = list.indexOf(e.currentTarget.ownerDocument.activeElement as HTMLElement);
    const next: Record<string, number> = {
      ArrowDown: (index + 1) % list.length,
      ArrowUp: (index - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    list[next[e.key]].focus();
  }

  function handleBlur() {
    if (!tabbing.current) return;
    tabbing.current = false;
    menuRef.current?.hidePopover();
  }

  // 項目の onClick より先に閉じて、フォーカスを戻す。項目からダイアログを開いたときに、
  // ダイアログが開いたボタンを「開いた要素」として受け取り、フォーカスを奪い返さないようにする
  function handleClickCapture(e: MouseEvent<HTMLDivElement>) {
    if ((e.target as Element).closest(ITEM_SELECTOR)) closeAndReturn();
  }

  return (
    <>
      <Button
        id={buttonId}
        variant={icon ? "ghost" : "secondary"}
        size={icon ? "icon" : "md"}
        aria-label={icon ? label : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        popoverTarget={menuId}
        className={className}
      >
        {/* 文字を Button の text-trim で包ませるため、Fragment で包まずに並べる */}
        {icon ?? label}
        {!icon && <ChevronDownIcon aria-hidden="true" className="size-4 text-icon" />}
      </Button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-labelledby={buttonId}
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onClickCapture={handleClickCapture}
        // 手前の層に出るので z- は付けない。anchor positioning では、ボタンの真下・左端そろえに置き、
        // 下に入らなければ上に出す。popover の既定の inset と margin を外して、置き場所の既定の揃えを使う
        className="inset-auto mx-0 my-1 min-w-48 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block]"
      >
        {children}
      </div>
    </>
  );
}

export interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 省いたときは ghost。削除のような破壊的な操作は danger にし、MenuSeparator の後ろの末尾に置く */
  variant?: Extract<ButtonVariant, "ghost" | "danger">;
  /** 外側の配置だけに使う */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const itemVariants: Record<NonNullable<MenuItemProps["variant"]>, string> = {
  ghost: "text-popover-foreground",
  danger: "text-danger-text",
};

// メニューの項目。フォーカスは矢印キーで動かすので、Tab キーで止まらないようにする
export function MenuItem({ variant = "ghost", type = "button", className, children, ...props }: MenuItemProps) {
  return (
    <button
      type={type}
      role="menuitem"
      tabIndex={-1}
      className={cn(
        "flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-md px-4 text-left text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        itemVariants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

// 破壊的な項目の前に置く区切り線。項目のまとまりの区切りを読み上げにも伝えるので、飾りにしない
export function MenuSeparator() {
  return <Separator decorative={false} className="my-1" />;
}
