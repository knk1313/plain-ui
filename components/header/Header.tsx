"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MenuIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Drawer } from "../drawer/Drawer.js";
import { cn } from "../../lib/cn.js";

// 768px（Tailwind の md）以上かどうか。md: のクラスと同じ境目で、ドロワーを閉じる
const WIDE_QUERY = "(min-width: 48rem)";

export interface HeaderProps {
  /** 左端に置く、アプリの名前やロゴ。ページ名は置かない */
  brand: ReactNode;
  /** 768px未満で、メニューのボタンから左のドロワーで開くナビゲーション。NavLink と NavGroup を並べる */
  nav: ReactNode;
  /** メニューの名前。ドロワーの見出しと、ドロワーの中の nav の aria-label になる。省いたときは「メニュー」 */
  navLabel?: string;
  /** 通知やユーザーメニューのような、どの画面にも共通の機能。その画面だけの操作は置かない */
  children?: ReactNode;
  /** 外側の配置だけに使う */
  className?: string;
}

// 画面の上に固定するヘッダー。768px以上ではメニューを Sidebar で常に表示するので、開くボタンは768px未満だけに出す。
// 768px未満のメニューは、Sidebar のドロワーと同じく、左から出すドロワー（Drawer）で開く
export function Header({ brand, nav, navLabel = "メニュー", children, className }: HeaderProps) {
  const [open, setOpen] = useState(false);

  // ドロワーを開いたまま画面が768px以上に広がったら閉じる。広い画面では Sidebar の区画がいつも出ているので、ドロワーは要らない
  useEffect(() => {
    if (!open || typeof matchMedia !== "function") return;
    const query = matchMedia(WIDE_QUERY);
    const closeIfWide = () => {
      if (query.matches) setOpen(false);
    };
    closeIfWide();
    query.addEventListener("change", closeIfWide);
    return () => query.removeEventListener("change", closeIfWide);
  }, [open]);

  return (
    <header className={cn("sticky top-0 z-10 border-b bg-background", className)}>
      <div className="flex h-14 items-center gap-2 px-4 md:px-6">
        <div className="md:hidden">
          <Button variant="ghost" size="icon" aria-label="メニューを開く" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <MenuIcon aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <div className="flex items-center font-semibold">{brand}</div>
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title={navLabel} side="left">
        {/* 項目を選んだら閉じる。画面を移っても開いたままにしない。押せない項目（href のない a）では閉じない */}
        <nav
          aria-label={navLabel}
          className="space-y-1"
          onClick={event => {
            if ((event.target as Element).closest("a[href]")) setOpen(false);
          }}
        >
          {nav}
        </nav>
      </Drawer>
    </header>
  );
}
