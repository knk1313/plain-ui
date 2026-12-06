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
import { placeBelowAnchor } from "../../lib/anchor.js";
import { cn } from "../../lib/cn.js";

export interface MenuProps {
  /** 開くボタンの名前。icon を渡したときは、ボタンの aria-label になる */
  label: string;
  /** 渡すと、アイコンだけのボタン（ghost、size="icon"）で開く。行の操作のメニューに使う */
  icon?: ReactNode;
  /**
   * 開くボタンの見た目。省いたときは secondary（icon を渡したときは、いつも ghost）。
   * 並びに溶け込ませたいボタン（タブの並びの末尾の「その他のタブ」）だけを ghost にする
   */
  variant?: Extract<ButtonVariant, "secondary" | "ghost">;
  /** MenuItem を2つ以上並べる。破壊的な項目は、MenuSeparator の後ろの末尾に置く */
  children: ReactNode;
  /** 開くボタンの外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 項目。押せない項目（aria-disabled）にも、矢印キーで止まる。何があり、なぜ押せないかを読めるようにする（WAI-ARIA APG のメニュー）
const ITEM_SELECTOR = '[role="menuitem"]';

// Popover API（popovertarget）で開閉し、キーボードの操作とフォーカスの戻しを自作する（docs/components/menu.md の「メニューの作り方」）
export function Menu({ label, icon, variant = "secondary", children, className }: MenuProps) {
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
    // anchor positioning に対応しないブラウザでだけ、ボタンの位置から計算して置く（lib/anchor.ts）
    if (e.newState === "open") placeBelowAnchor(e.currentTarget, trigger());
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
    const item = (e.target as Element).closest(ITEM_SELECTOR);
    // 押せない項目を押しても、閉じずに残す
    if (item && item.getAttribute("aria-disabled") !== "true") closeAndReturn();
  }

  return (
    <>
      <Button
        id={buttonId}
        variant={icon ? "ghost" : variant}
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
        className="inset-auto mx-0 my-1 min-w-48 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-1 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block]"
      >
        {children}
      </div>
    </>
  );
}

export interface MenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 省いたときは ghost。削除のような破壊的な操作は danger にし、MenuSeparator の後ろの末尾に置く */
  variant?: Extract<ButtonVariant, "ghost" | "danger">;
  /**
   * 押せなくする。矢印キーでは止まり、押しても何もしない（disabled の属性ではなく aria-disabled にする）。
   * 権限がなくて押せないときは、description に押せない理由と権限の得方を書く（docs/interaction/permissions.md の権限）
   */
  disabled?: boolean;
  /** 項目の下に出す補足。押せない理由と権限の得方など。項目に aria-describedby で結ぶ */
  description?: string;
  /** 外側の配置だけに使う */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const itemVariants: Record<NonNullable<MenuItemProps["variant"]>, string> = {
  ghost: "text-popover-foreground",
  danger: "text-danger-text",
};

// メニューの項目。フォーカスは矢印キーで動かすので、Tab キーで止まらないようにする
export function MenuItem({ variant = "ghost", type = "button", disabled, description, className, children, onClick, ...props }: MenuItemProps) {
  const descriptionId = useId();
  return (
    <button
      {...props}
      type={type}
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      aria-describedby={description ? cn(props["aria-describedby"], descriptionId) : props["aria-describedby"]}
      className={cn(
        "flex min-h-11 w-full flex-col items-start justify-center rounded-md px-4 py-2 text-left text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent",
        itemVariants[variant],
        className,
      )}
      onClick={event => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {/* 押せないときに薄くするのは名前だけにする。理由は読めるように、薄くしない */}
      <span className={cn("flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]", disabled && "opacity-50")}>{children}</span>
      {description && (
        // 項目の名前に混ぜないように読み上げから外し、aria-describedby で説明として読ませる
        <span id={descriptionId} aria-hidden="true" className="max-w-56 text-muted-foreground">
          {description}
        </span>
      )}
    </button>
  );
}

// 破壊的な項目の前に置く区切り線。項目のまとまりの区切りを読み上げにも伝えるので、飾りにしない
export function MenuSeparator() {
  return <Separator decorative={false} className="my-1" />;
}
