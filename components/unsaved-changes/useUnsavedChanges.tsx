"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { DiscardChangesDialog } from "../dialog/DiscardChangesDialog.js";

export interface UnsavedChanges {
  /**
   * アプリの中で別の画面へ移る前に呼ぶ。保存していない変更がなければ、すぐに leave を呼ぶ。
   * あれば確認のダイアログを開き、「変更を破棄する」で leave を、キャンセルかEscキーで stay を呼ぶ。
   * ルーターとのつなぎ（移動を止める、移る、止めた移動を取り消す）は、leave と stay に書く
   */
  confirmLeave: (leave: () => void, stay?: () => void) => void;
  /** 確認のダイアログ。フォームの画面のどこかに置く */
  confirmDialog: ReactNode;
}

interface PendingLeave {
  leave: () => void;
  stay?: () => void;
}

// 保存していない変更があるまま画面を離れるときの確認（docs/form/unsaved-changes.md）。
// タブやウィンドウを閉じる、再読み込み、アプリの外へ移るときは、dirty の間だけ beforeunload を登録して、ブラウザの確認を出す。
// アプリの中の移動はルーターによって作り方が違うので、確認のダイアログを開く confirmLeave を返し、つなぎは使う側が書く
export function useUnsavedChanges(dirty: boolean): UnsavedChanges {
  const [pending, setPending] = useState<PendingLeave | null>(null);
  // confirmLeave を描くたびに作り直さないように、今の dirty を ref で読む（ルーターの effect の依存に入れても動き直さない）
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  // 確認で破棄を選んだ後の移動（location.assign など）で、ブラウザの確認をもう一度出さない
  const leaving = useRef(false);
  // 確認のダイアログが閉じたのが、破棄したためか（そうでなければ、留まる）
  const discarded = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    leaving.current = false;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const confirmLeave = useCallback((leave: () => void, stay?: () => void) => {
    if (!dirtyRef.current) {
      leave();
      return;
    }
    setPending({ leave, stay });
  }, []);

  const confirmDialog = (
    <DiscardChangesDialog
      open={pending !== null}
      action="leave"
      onDiscard={() => {
        discarded.current = true;
        leaving.current = true;
        pending?.leave();
      }}
      onClose={() => {
        if (!discarded.current) pending?.stay?.();
        discarded.current = false;
        setPending(null);
      }}
    />
  );

  return { confirmLeave, confirmDialog };
}
