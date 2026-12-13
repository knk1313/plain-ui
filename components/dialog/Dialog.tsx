"use client";

import type { ReactNode } from "react";
import { DialogFrame } from "./DialogFrame.js";
import { useDiscardOnClose } from "./useDiscardOnClose.js";

export interface DialogProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、暗幕、右上の閉じるボタン（×）、中のボタンで閉じたとき。open を false にする */
  onClose: () => void;
  /** 見出し。aria-labelledby でダイアログの名前になる */
  title: string;
  /**
   * 送信している間 true にする。Escキー、暗幕、右上の閉じるボタン（×）のどれでも閉じなくする。
   * × は押せなくするが、フォーカスは外さない。送信のボタンの処理中は、Button の pending で示す
   */
  pending?: boolean;
  /**
   * 保存していない変更がある間 true にする。Escキー、暗幕、×、children の関数に渡す close で閉じようとしたときに、
   * 閉じる前に変更を破棄するかの確認を重ねて出す。破棄したときだけ onClose を呼ぶ
   */
  dirty?: boolean;
  /**
   * フォームとボタンなどの中身。関数を渡すと、閉じる関数 close を受け取る。
   * キャンセルのボタンには close を渡し、dirty の確認を通す（保存できて閉じるときは、open を直接 false にする）
   */
  children: ReactNode | ((close: () => void) => ReactNode);
}

// 入力や編集のためのダイアログ。暗幕を押すと閉じる。右上に閉じるボタン（CloseButton）を内蔵する。
// 閉じた後は開いた要素へフォーカスを戻す。送信中（pending）は閉じない。
// 保存していない変更がある（dirty）ときは、閉じる前に確認のダイアログ（ConfirmDialog）を重ねて出す
export function Dialog({ open, onClose, title, pending = false, dirty = false, children }: DialogProps) {
  // 閉じる前の確認は、SettingsModal と共有する（useDiscardOnClose）
  const { requestClose, dismissible, onCloseRequest, confirmDialog } = useDiscardOnClose({ open, onClose, pending, dirty });

  return (
    <>
      {/* 確認のダイアログを先に置く（後片付けの順。useDiscardOnClose を参照） */}
      {confirmDialog}
      <DialogFrame
        open={open}
        onClose={onClose}
        title={title}
        closeOnBackdrop
        closeButton
        dismissible={dismissible}
        onCloseRequest={onCloseRequest}
      >
        {typeof children === "function" ? children(requestClose) : children}
      </DialogFrame>
    </>
  );
}
