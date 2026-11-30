import { useEffect, useRef } from "react";
import { Button } from "../button/Button.js";
import { DialogFrame } from "./DialogFrame.js";

export interface ConfirmDialogProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、キャンセル、実行のボタンで閉じたとき。open を false にする */
  onClose: () => void;
  /** 対象と操作（例：このドキュメントを完全に削除しますか？） */
  title: string;
  /** 操作の結果。元に戻せないなら、そのことを書く */
  description: string;
  /** 実行のボタンの文言（例：完全に削除する） */
  confirmLabel: string;
  /** 実行のボタンを押したとき。押した後、ダイアログは閉じる */
  onConfirm: () => void;
}

// 取り消せない操作を実行する前の確認。暗幕を押しても閉じない（Escキーとキャンセルでは閉じる）。
// 開いた直後のフォーカスはキャンセルに置き、実行のボタンには置かない（docs/components.md の禁止事項）
export function ConfirmDialog({ open, onClose, title, description, confirmLabel, onConfirm }: ConfirmDialogProps) {
  const actionsRef = useRef<HTMLDivElement>(null);
  // React の autoFocus は DOM に autofocus の属性を書かず、閉じた <dialog> の中では効かない。
  // 子の DialogFrame の effect で showModal() した後に、先頭のキャンセルへフォーカスを移す
  useEffect(() => {
    if (open) actionsRef.current?.querySelector("button")?.focus();
  }, [open]);
  return (
    <DialogFrame open={open} onClose={onClose} title={title} description={description} closeOnBackdrop={false}>
      <div ref={actionsRef} className="flex flex-wrap justify-end gap-2">
        <Button onClick={onClose}>キャンセル</Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </DialogFrame>
  );
}
