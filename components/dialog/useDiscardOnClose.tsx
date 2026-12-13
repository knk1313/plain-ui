"use client";

import { useState, type ReactNode } from "react";
import { DiscardChangesDialog } from "./DiscardChangesDialog.js";

// Dialog と SettingsModal が共通で使う、保存していない変更があるときに、閉じる前に破棄するかを確かめる仕組み。
// components/index.ts からは書き出さない
export interface UseDiscardOnCloseOptions {
  open: boolean;
  onClose: () => void;
  /** 送信している間。閉じようとしても何もしない */
  pending: boolean;
  /** 保存していない変更がある間。閉じようとしたときに、確認のダイアログを重ねて出す */
  dirty: boolean;
}

export interface DiscardOnClose {
  /** 閉じようとしたとき。送信中は何もせず、変更があれば確認を出し、なければ onClose を呼ぶ */
  requestClose: () => void;
  /** 閉じられるか。送信中と、確認を出している間は false（useModalDialog の dismissible に渡す） */
  dismissible: boolean;
  /** dirty の間だけ requestClose。useModalDialog の onCloseRequest に渡す */
  onCloseRequest: (() => void) | undefined;
  /** 確認のダイアログ。破棄して両方を閉じるときの後片付けの順のため、閉じる対象の <dialog> より前に置く */
  confirmDialog: ReactNode;
}

export function useDiscardOnClose({ open, onClose, pending, dirty }: UseDiscardOnCloseOptions): DiscardOnClose {
  const [confirming, setConfirming] = useState(false);
  // 確認の途中で使う側が閉じたときは、確認も終える（開き直したときに確認から始めない）
  if (!open && confirming) setConfirming(false);

  function requestClose() {
    if (pending || confirming) return;
    if (dirty) setConfirming(true);
    else onClose();
  }

  return {
    requestClose,
    // 確認を出している間は、下のダイアログを閉じない（Chrome が確認のEscキーで一緒に閉じたときは開き直す）
    dismissible: !pending && !confirming,
    onCloseRequest: dirty ? requestClose : undefined,
    // React は前に置いたほうの後片付けを先に行う。破棄して両方を閉じるとき、確認が先に閉じて、
    // フォーカスを下のダイアログの中へ戻してから、下のダイアログが開いた要素へフォーカスを戻す
    confirmDialog: (
      <DiscardChangesDialog open={open && confirming} onClose={() => setConfirming(false)} onDiscard={onClose} action="close" />
    ),
  };
}
