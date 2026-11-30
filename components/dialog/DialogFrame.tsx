import { useId, type ReactNode } from "react";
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
  /** false の間は、Escキーでも閉じない。確認のダイアログの処理中に使う */
  dismissible?: boolean;
  children: ReactNode;
}

// Dialog と ConfirmDialog の見た目の枠。開閉とフォーカスの管理は useModalDialog に任せる（Drawer と共有する）
export function DialogFrame({ open, onClose, title, description, closeOnBackdrop, role, dismissible = true, children }: DialogFrameProps) {
  const { ref, handlers } = useModalDialog({ open, onClose, closeOnBackdrop, dismissible });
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
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <h2 id={titleId} className="text-xl font-semibold leading-normal">{title}</h2>
          {description && <p id={descriptionId} className="leading-relaxed">{description}</p>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
