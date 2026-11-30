"use client";

import { useId, useState, type ReactNode } from "react";
import { MenuIcon, XIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";

export interface HeaderProps {
  /** 左端に置く、アプリの名前やロゴ。ページ名は置かない */
  brand: ReactNode;
  /** 768px未満で、メニューのボタンから開くナビゲーション */
  nav: ReactNode;
  /** 通知やユーザーメニューのような、どの画面にも共通の機能。その画面だけの操作は置かない */
  children?: ReactNode;
  /** 外側の配置だけに使う */
  className?: string;
}

// 画面の上に固定するヘッダー。768px以上ではメニューを常に表示するので、開くボタンは768px未満だけに出す
export function Header({ brand, nav, children, className }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const navId = useId();
  return (
    <header className={cn("sticky top-0 z-10 border-b bg-background", className)}>
      <div className="flex h-14 items-center gap-2 px-4 md:px-6">
        <div className="md:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label={open ? "メニューを閉じる" : "メニューを開く"}
            aria-expanded={open}
            aria-controls={navId}
            onClick={() => setOpen(o => !o)}
          >
            {open ? <XIcon aria-hidden="true" className="size-4" /> : <MenuIcon aria-hidden="true" className="size-4" />}
          </Button>
        </div>
        <div className="flex items-center font-semibold">{brand}</div>
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
      {/* 項目を選んだら閉じる。画面を移っても開いたままだと、本文を押し下げ続けるため */}
      <div
        id={navId}
        hidden={!open}
        className="border-t px-4 py-2 md:hidden"
        onClick={e => {
          if ((e.target as Element).closest("a")) setOpen(false);
        }}
      >
        {nav}
      </div>
    </header>
  );
}
