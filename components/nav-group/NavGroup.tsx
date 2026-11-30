"use client";

import { useId, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface NavLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  /** 今いる画面の項目。詳細の画面でも、所属する項目を選択状態にする */
  current?: boolean;
  children: ReactNode;
}

// メニューの項目。選択状態は、色に加えて文字の太さでも示す
export function NavLink({ current, className, children, ...props }: NavLinkProps) {
  return (
    <a
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-2 rounded-md px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        current ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-secondary",
        className,
      )}
      {...props}
    >
      {children}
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
        className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="text-trim">{label}</span>
        <ChevronDownIcon
          aria-hidden="true"
          className={cn("ml-auto size-4 text-icon transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
        />
      </button>
      <div id={listId} hidden={!open} className="space-y-1 pl-3">
        {children}
      </div>
    </div>
  );
}
