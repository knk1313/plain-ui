"use client";

import { useId, useLayoutEffect, useState, type ReactNode } from "react";
import { CloseButton } from "../close-button/CloseButton.js";
import { useModalDialog } from "../dialog/useModalDialog.js";
import { cn } from "../../lib/cn.js";

export interface DrawerProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、暗幕、閉じるボタン、中のボタンで閉じたとき。open を false にする */
  onClose: () => void;
  /** 見出し。aria-labelledby でドロワーの名前になる */
  title: string;
  /** 出す端。省いたときは右。768px未満のナビゲーションは左から出す */
  side?: "right" | "left";
  /** ナビゲーションや詳細などの中身 */
  children: ReactNode;
}

// 出す端ごとの寄せ方と、出るときの動き（外から端へ滑り込む）。
// クラスを組み立てずに書く（Tailwind が読み取れるようにする）
const sideClasses: Record<NonNullable<DrawerProps["side"]>, string> = {
  right: "ml-auto mr-0 border-l starting:translate-x-full",
  left: "ml-0 mr-auto border-r starting:-translate-x-full",
};

// 画面の端から出すパネル。Dialog と同じく、ネイティブの <dialog> を showModal() で最前面の層に出し、
// 開閉とフォーカスの管理（暗幕とEscキーで閉じる、閉じた後のフォーカスの戻し、後ろのスクロールの停止）は useModalDialog に任せる。
// 最前面の層に出るので、z-index は付けない
export function Drawer({ open, onClose, title, side = "right", children }: DrawerProps) {
  const { ref, handlers } = useModalDialog({ open, onClose, closeOnBackdrop: true });
  const titleId = useId();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...handlers}
      // 高さは画面いっぱい（h-dvh）にし、幅の上限はブラウザの既定（画面の幅から余白を引いた値）に任せて、暗幕を押せる所を残す。
      // 出るときは 200ms で位置だけを動かし、動きを減らす設定では動かさない
      className={cn(
        "my-0 h-dvh max-h-dvh w-80 bg-popover p-0 text-popover-foreground shadow-lg transition-transform duration-200 backdrop:bg-overlay/50 motion-reduce:transition-none",
        sideClasses[side],
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b py-2 pl-6 pr-2">
          <h2 id={titleId} className="flex-1 text-xl font-semibold leading-normal">{title}</h2>
          <CloseButton onClick={() => ref.current?.close()} />
        </div>
        {/* はみ出す分は、この中だけでスクロールする。下端はホームバーに重ねない */}
        <ScrollableBody title={title}>{children}</ScrollableBody>
      </div>
    </dialog>
  );
}

// 中身のスクロールする枠。中身が縦にはみ出したときだけ、名前つきの region にし、Tab で止まれるようにする。
// 文章だけの長い中身でも、キーボードの矢印キーで読み進められるようにするため（ChartFrame の値の表と同じ形）。
// 収まっているときは、Tab の止まる所もランドマークも増やさない。中身の高さが変わったときも測り直す
function ScrollableBody({ title, children }: { title: string; children: ReactNode }) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  useLayoutEffect(() => {
    if (!node) return;
    const measure = () => setOverflowing(node.scrollHeight > node.clientHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    // 中身の高さが変わったときも測る
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, [node]);
  return (
    <div
      ref={setNode}
      {...(overflowing ? { role: "region", "aria-label": `${title}の内容`, tabIndex: 0 } : {})}
      className="flex-1 overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <div>{children}</div>
    </div>
  );
}
