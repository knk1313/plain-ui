import { ConfirmDialog } from "./ConfirmDialog.js";

// 保存していない変更を破棄するかの確認。文言は docs/form/unsaved-changes.md の決まった文言にする。
// Dialog と SettingsModal の dirty（useDiscardOnClose）と useUnsavedChanges が共通で使う。components/index.ts からは書き出さない
export interface DiscardChangesDialogProps {
  open: boolean;
  /** キャンセル、Escキーで閉じたとき（破棄しないで留まる）と、破棄した後に呼ぶ */
  onClose: () => void;
  /** 変更を破棄するのボタンを押したとき */
  onDiscard: () => void;
  /** 何をすると変更が失われるか。ダイアログを閉じるときは close、画面を移るときは leave */
  action: "close" | "leave";
}

// 本文は、離れ方に合わせて動詞だけを変える
const descriptions: Record<DiscardChangesDialogProps["action"], string> = {
  close: "閉じると、入力した内容は元に戻せません。",
  leave: "移動すると、入力した内容は元に戻せません。",
};

export function DiscardChangesDialog({ open, onClose, onDiscard, action }: DiscardChangesDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title="保存していない変更を破棄しますか？"
      description={descriptions[action]}
      confirmLabel="変更を破棄する"
      confirmVariant="danger"
      onConfirm={onDiscard}
    />
  );
}
