"use client";

import { useEffect, useRef, type DialogHTMLAttributes, type RefObject } from "react";

// Dialog、ConfirmDialog、Drawer、CommandPalette が共通で使う、ネイティブの <dialog> の開閉とフォーカスの管理。
// components/index.ts からは書き出さない
export interface UseModalDialogOptions {
  open: boolean;
  onClose: () => void;
  /** 暗幕を押したときに閉じるか。確認のダイアログでは閉じない */
  closeOnBackdrop: boolean;
  /** false の間は、Escキーでも閉じない。確認のダイアログの処理中に使う */
  dismissible?: boolean;
  /**
   * 渡したときは、Escキーと暗幕で閉じずに、代わりにこの関数を呼ぶ。閉じるかどうかは使う側が決める。
   * 保存していない変更があるフォームのダイアログで、閉じる前に確認を出すのに使う
   */
  onCloseRequest?: () => void;
}

// 開いているダイアログと、それを開いたときにフォーカスのあった要素。重ねて開いたダイアログは、下から順とは限らずに閉じる
// （下のダイアログの操作を上の確認で実行して、両方を同時に閉じるときなど）。1つずつ元の値を覚えて戻すと、
// 下が先に閉じたときに、後ろのスクロールが止まったままになり、フォーカスも閉じたダイアログの中へ戻るので、まとめて数える
interface OpenDialog {
  dialog: HTMLDialogElement;
  opener: HTMLElement | null;
}
const openDialogs: OpenDialog[] = [];
// 1つ目のダイアログを開く前の、ページのスクロールの値
let pageOverflow = "";

type DialogHandlers = Pick<DialogHTMLAttributes<HTMLDialogElement>, "onCancel" | "onClose" | "onPointerDown" | "onClick">;

// ネイティブの <dialog> を showModal() で開く（docs/components/dialog.md の「ダイアログの作り方」）。
// 手前の層、暗幕、外の操作の無効化、Escキーで閉じることはブラウザに任せ、
// open との同期、暗幕を押したときの閉じ方、後ろのスクロールの停止、閉じた後のフォーカスの戻しだけを持つ。
// 返す ref と handlers を、<dialog> にそのまま渡す
export function useModalDialog({
  open,
  onClose,
  closeOnBackdrop,
  dismissible = true,
  onCloseRequest,
}: UseModalDialogOptions): {
  ref: RefObject<HTMLDialogElement | null>;
  handlers: DialogHandlers;
} {
  const ref = useRef<HTMLDialogElement>(null);
  // 暗幕の上で押し始めたか。中の文字を選んだまま暗幕の上で離したときに閉じないようにする
  const pressedBackdrop = useRef(false);
  // Escキーを押したときにフォーカスがあった要素。閉じられないのにブラウザが閉じたときに、開き直してここへ戻す
  const focusedOnCancel = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const entry: OpenDialog = { dialog, opener: document.activeElement instanceof HTMLElement ? document.activeElement : null };
    // 1つでも開いている間は、後ろのページのスクロールを止める。すべて閉じたら元の値に戻す
    const root = document.documentElement;
    if (openDialogs.length === 0) {
      pageOverflow = root.style.overflow;
      root.style.overflow = "hidden";
    }
    openDialogs.push(entry);
    if (!dialog.open) dialog.showModal();
    return () => {
      openDialogs.splice(openDialogs.indexOf(entry), 1);
      if (openDialogs.length === 0) root.style.overflow = pageOverflow;
      // このダイアログの中から開いたダイアログが残っていれば、戻す先を、このダイアログを開いた要素に引き継ぐ
      for (const other of openDialogs) {
        if (other.opener && dialog.contains(other.opener)) other.opener = entry.opener;
      }
      const { opener } = entry;
      if (dialog.open) dialog.close();
      // フォーカスがダイアログの中か body に残っているときだけ、開いた要素へ戻す。
      // 使う側が別の場所へフォーカスを移したときは、それを優先する
      const active = document.activeElement;
      const lost = !active || active === document.body || dialog.contains(active);
      if (lost && opener?.isConnected) opener.focus();
    };
  }, [open]);

  // onCancel と onClose には、中で起きた別の cancel と close も届く。中に置いた確認のダイアログを閉じたときと
  // （React は、部品の親子の順に外側のハンドラーも呼ぶ）、<input type="file"> の窓を選ばずに閉じたとき（DOM の親へ伝わる）である。
  // このダイアログを閉じる操作ではないので、<dialog> そのものに起きたときだけ受ける
  const handlers: DialogHandlers = {
    // Escキーやボタンで閉じたことを受け取り、使う側の open に伝える
    onCancel: event => {
      if (event.target !== event.currentTarget) return;
      const active = document.activeElement;
      focusedOnCancel.current = active instanceof HTMLElement && event.currentTarget.contains(active) ? active : null;
      if (!dismissible) {
        event.preventDefault();
        return;
      }
      if (onCloseRequest) {
        event.preventDefault();
        onCloseRequest();
      }
    },
    onClose: event => {
      if (event.target !== event.currentTarget) return;
      if (!open) return;
      // Chrome は、利用者の操作を挟まずに続けて押されたEscキーの cancel を取り消せず、閉じてしまう
      // （上に重ねた確認のダイアログのEscキーで、下のダイアログまで一緒に閉じることもある）。
      // 閉じられない間や、閉じる前に確かめる間に閉じたときは、開き直して open との同期を保ち、
      // Escキーを押したときの要素へフォーカスを戻す
      if (!dismissible || onCloseRequest) {
        const dialog = event.currentTarget;
        dialog.showModal();
        if (focusedOnCancel.current && dialog.contains(focusedOnCancel.current)) focusedOnCancel.current.focus();
        if (dismissible) onCloseRequest?.();
        return;
      }
      onClose();
    },
    onPointerDown: event => {
      pressedBackdrop.current = event.target === event.currentTarget;
    },
    onClick: event => {
      // 中身は内側の要素が覆うので、<dialog> そのものに当たったクリックは暗幕を押したものになる
      const onBackdrop = pressedBackdrop.current && event.target === event.currentTarget;
      pressedBackdrop.current = false;
      // 閉じられない間（処理中、送信中）は、暗幕を押しても閉じる操作そのものをしない。
      // 閉じる前に確かめるときは、閉じずに使う側へ伝える
      if (!closeOnBackdrop || !dismissible || !onBackdrop) return;
      if (onCloseRequest) onCloseRequest();
      else event.currentTarget.close();
    },
  };

  return { ref, handlers };
}
