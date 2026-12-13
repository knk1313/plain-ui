"use client";

import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { CloseButton } from "../close-button/CloseButton.js";
import { useModalDialog } from "./useModalDialog.js";

// Dialog と ConfirmDialog が共通で使う枠。components/index.ts からは書き出さない
export interface DialogFrameProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** 暗幕を押したときに閉じるか。確認のダイアログでは閉じない */
  closeOnBackdrop: boolean;
  /** 役割。確認のダイアログは alertdialog にする。省いたときは <dialog> の既定の dialog */
  role?: "alertdialog";
  /**
   * false の間は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。× は押せなくするが、フォーカスは外さない。
   * 確認のダイアログの処理中と、フォームのダイアログの送信中に使う
   */
  dismissible?: boolean;
  /** 渡したときは、Escキー、暗幕、閉じるボタン（×）で閉じずに、代わりに呼ぶ（useModalDialog の onCloseRequest） */
  onCloseRequest?: () => void;
  /** 右上に閉じるボタン（×）を置くか。フォームのダイアログには置き、確認のダイアログには置かない */
  closeButton?: boolean;
  children: ReactNode;
}

// Dialog と ConfirmDialog の見た目の枠。開閉とフォーカスの管理は useModalDialog に任せる（Drawer と共有する）
export function DialogFrame({
  open,
  onClose,
  title,
  description,
  closeOnBackdrop,
  role,
  dismissible = true,
  onCloseRequest,
  closeButton = false,
  children,
}: DialogFrameProps) {
  const { ref, handlers } = useModalDialog({ open, onClose, closeOnBackdrop, dismissible, onCloseRequest });
  const titleId = useId();
  const descriptionId = useId();

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      {...handlers}
      // 幅の上限と高さの上限はブラウザの既定（画面の幅と高さから余白を引いた値）に任せ、はみ出す分は中でスクロールする
      className="m-auto w-lg rounded-lg bg-popover p-0 text-popover-foreground shadow-lg backdrop:bg-overlay/50"
    >
      {/* 閉じるボタンは、見た目では見出しの右に置くが、DOM では中身の後ろに置く。
          showModal() は中の最初のフォーカスできる要素へフォーカスを移すので、前に置くと、
          フォームの最初の入力欄ではなく閉じるボタンにフォーカスが乗る。grid の配置で、見た目の位置だけを1行目に移す */}
      <div className={cn("grid gap-y-6 p-6", closeButton && "grid-cols-[minmax(0,1fr)_auto] gap-x-4")}>
        <div className="col-start-1 row-start-1 space-y-2">
          <h2 id={titleId} className="text-xl font-semibold leading-normal">{title}</h2>
          {description && <p id={descriptionId} className="leading-relaxed">{description}</p>}
        </div>
        <div className="col-span-full space-y-6">{children}</div>
        {closeButton && (
          // 見出しの1行の高さ（h-lh）の中で中央に揃え、44pxの押せる範囲は上下にはみ出させる。
          // 右は、アイコンを見出しの左の余白と近い位置に寄せる
          // lint-ignore SPACING-003 44pxの押せる範囲の内側の空きの分だけ、見えるアイコンを右の端へ寄せる（押せる範囲は外へはみ出してよい。docs/spacing/scale.md の例外）
          <div className="col-start-2 row-start-1 -mr-2 flex h-lh items-center text-xl leading-normal">
            {/* 閉じられない間は、disabled ではなく aria-disabled にし、押しても何もしない。
                disabled にすると、× にあったフォーカスが外れ、画面の先頭に飛ぶ（Button の pending と同じ作り） */}
            <CloseButton
              aria-disabled={!dismissible || undefined}
              onClick={() => {
                if (!dismissible) return;
                if (onCloseRequest) onCloseRequest();
                else onClose();
              }}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
