"use client";

import { useId, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface NavLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  /** 今いる画面の項目。詳細の画面でも、所属する項目を選択状態にする */
  current?: boolean;
  /**
   * 押せなくする。リンク（href）を外し、aria-disabled を付ける。Tab キーでは止まり、押しても移動しない。
   * 権限を得られる見込みがあるときに使い、description に押せない理由と権限の得方を書く（docs/navigation/menu-items.md の「メニュー項目」）
   */
  disabled?: boolean;
  /** 項目の下に出す補足。押せない理由と権限の得方など。項目に aria-describedby で結ぶ */
  description?: string;
  children: ReactNode;
}

// メニューの項目。選択状態は、色に加えて文字の太さでも示す
export function NavLink({ href, current, disabled, description, className, children, onClick, ...props }: NavLinkProps) {
  const descriptionId = useId();
  return (
    <a
      {...props}
      // 押せない項目は href を外す。href のない a はリンクの役割を持たないので、role="link" を付け、Tab キーで止まるように tabIndex を付ける
      href={disabled ? undefined : href}
      role={disabled ? "link" : props.role}
      tabIndex={disabled ? (props.tabIndex ?? 0) : props.tabIndex}
      aria-disabled={disabled || undefined}
      aria-current={current ? "page" : undefined}
      aria-describedby={description ? cn(props["aria-describedby"], descriptionId) : props["aria-describedby"]}
      className={cn(
        "flex min-h-11 flex-col items-start justify-center rounded-md px-4 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed",
        current ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-secondary aria-disabled:hover:bg-transparent",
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
      <span className={cn("flex items-center gap-2", disabled && "opacity-50")}>{children}</span>
      {description && (
        // 項目の名前に混ぜないように読み上げから外し、aria-describedby で説明として読ませる
        <span id={descriptionId} aria-hidden="true" className="font-normal text-muted-foreground">
          {description}
        </span>
      )}
    </a>
  );
}

export interface NavGroupProps {
  /** グループの名前。開閉だけに使い、画面へのリンクにはしない */
  label: string;
  /** NavLink を並べる。グループの中にグループを入れない（2段まで） */
  children: ReactNode;
  /** 最初から開いておく。今いる画面の項目を含むグループは開いておく */
  defaultOpen?: boolean;
}

export function NavGroup({ label, children, defaultOpen = false }: NavGroupProps) {
  const [open, setOpen] = useState(defaultOpen);
  const listId = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(o => !o)}
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="text-trim">{label}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn("ml-auto size-4 text-icon transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
        />
      </button>
      <div id={listId} hidden={!open} className="space-y-1 pl-4">
        {children}
      </div>
    </div>
  );
}
