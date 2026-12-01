"use client";

import { useEffect, type ReactNode } from "react";
import { Drawer } from "../drawer/Drawer.js";
import { cn } from "../../lib/cn.js";

// 768px（Tailwind の md）以上かどうか。md: のクラスと同じ境目で、ドロワーを閉じる
const WIDE_QUERY = "(min-width: 48rem)";

// ドロワーを Sidebar に持たせるときと、持たせないとき（Header の nav に任せるとき）で、open と onClose を両方渡すか、両方省く
type SidebarDrawerProps =
  | {
      /**
       * 768px未満で、メニューをドロワー（左から出す）で開いているか。開閉は使う側で持ち、開くボタンも使う側で768px未満だけに置く。
       * Header と組むときは渡さない（768px未満のメニューは Header の nav に任せる）
       */
      open: boolean;
      /** Escキー、暗幕、閉じるボタン、項目を選んだとき、画面が768px以上に広がったときに呼ばれる。open を false にする */
      onClose: () => void;
    }
  | { open?: undefined; onClose?: undefined };

export type SidebarProps = SidebarDrawerProps & {
  /** メニューの名前。nav の aria-label と、ドロワーの見出しになる。省いたときは「メニュー」 */
  label?: string;
  /** Header の下に置く。上端を Header の高さ（56px）だけ下げて止め、高さもその分だけ減らす */
  belowHeader?: boolean;
  /**
   * 本文をスクロールしても、区画を画面に残すか。省いたときは true。
   * ページの左に置くメニューでは残す。カードの中の見本のように、ページの一部として置くときは false にする
   */
  sticky?: boolean;
  /** NavLink と NavGroup を並べる。画面だけの操作のボタンは入れない（docs/navigation/menu-items.md） */
  children: ReactNode;
  /** 外側の配置（余白）だけに使う */
  className?: string;
};

// 画面の左に置くメニューの区画（docs/components/sidebar.md）。
// 768px以上では、畳まずに名前つきの項目をいつも出す。アイコンだけの細い帯には畳まない（NAVIGATION-018）。
// 768px未満では区画を隠し、open と onClose を渡したときだけ、同じ項目を左から出すドロワーで開く
export function Sidebar({ label = "メニュー", open, onClose, belowHeader = false, sticky = true, children, className }: SidebarProps) {
  const hasDrawer = onClose !== undefined;

  // ドロワーを開いたまま画面が768px以上に広がったら閉じる。広い画面では区画がいつも出ているので、ドロワーは要らない
  useEffect(() => {
    if (!open || !onClose || typeof matchMedia !== "function") return;
    const query = matchMedia(WIDE_QUERY);
    const closeIfWide = () => {
      if (query.matches) onClose();
    };
    closeIfWide();
    query.addEventListener("change", closeIfWide);
    return () => query.removeEventListener("change", closeIfWide);
  }, [open, onClose]);

  return (
    <>
      {/* sticky のときは、本文をスクロールしても区画を画面に残し、長いメニューは区画の中だけでスクロールする */}
      <nav
        aria-label={label}
        className={cn(
          "hidden w-60 shrink-0 self-start p-4 md:block",
          sticky && "sticky overflow-y-auto",
          sticky && (belowHeader ? "top-14 max-h-[calc(100dvh-3.5rem)]" : "top-0 max-h-dvh"),
          className,
        )}
      >
        <div className="space-y-1">{children}</div>
      </nav>
      {hasDrawer && (
        <Drawer open={open} onClose={onClose} title={label} side="left">
          {/* 項目を選んだら閉じる。画面を移っても開いたままにしない。押せない項目（href のない a）では閉じない */}
          <nav
            aria-label={label}
            className="space-y-1"
            onClick={event => {
              if ((event.target as Element).closest("a[href]")) onClose();
            }}
          >
            {children}
          </nav>
        </Drawer>
      )}
    </>
  );
}
