import { useState, type ReactNode } from "react";
import { DialogFrame } from "./DialogFrame.js";
import { DiscardChangesDialog } from "./DiscardChangesDialog.js";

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
  const [confirming, setConfirming] = useState(false);
  // 確認の途中で使う側が閉じたときは、確認も終える（開き直したときに確認から始めない）
  if (!open && confirming) setConfirming(false);

  // 閉じようとしたとき。送信中は何もせず、変更があれば確認を出し、なければ閉じる
  function requestClose() {
    if (pending || confirming) return;
    if (dirty) setConfirming(true);
    else onClose();
  }

  return (
    <>
      {/* 確認のダイアログを先に置く。破棄して両方を閉じるとき、React は前に置いたほうの後片付けを先に行う。
          確認が先に閉じて、フォーカスをこのダイアログの中へ戻してから、このダイアログが開いた要素へフォーカスを戻す */}
      <DiscardChangesDialog
        open={open && confirming}
        onClose={() => setConfirming(false)}
        onDiscard={onClose}
        action="close"
      />
      <DialogFrame
        open={open}
        onClose={onClose}
        title={title}
        closeOnBackdrop
        closeButton
        // 確認を出している間は、下のこのダイアログを閉じない（Chrome が確認のEscキーで一緒に閉じたときは開き直す）
        dismissible={!pending && !confirming}
        onCloseRequest={dirty ? requestClose : undefined}
      >
        {typeof children === "function" ? children(requestClose) : children}
      </DialogFrame>
    </>
  );
}
