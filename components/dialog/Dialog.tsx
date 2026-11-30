import type { ReactNode } from "react";
import { DialogFrame } from "./DialogFrame.js";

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
  /** フォームとボタンなどの中身 */
  children: ReactNode;
}

// 入力や編集のためのダイアログ。暗幕を押すと閉じる。右上に閉じるボタン（CloseButton）を内蔵する。
// 閉じた後は開いた要素へフォーカスを戻す。送信中（pending）は閉じない
export function Dialog({ open, onClose, title, pending = false, children }: DialogProps) {
  return (
    <DialogFrame open={open} onClose={onClose} title={title} closeOnBackdrop closeButton dismissible={!pending}>
      {children}
    </DialogFrame>
  );
}
