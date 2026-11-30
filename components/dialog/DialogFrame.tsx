import { useEffect, useId, useRef, type ReactNode } from "react";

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

// ネイティブの <dialog> を showModal() で開く（docs/components.md の「ダイアログの作り方」）。
// 手前の層、暗幕、外の操作の無効化、Escキーで閉じることはブラウザに任せ、
// open との同期、暗幕を押したときの閉じ方、後ろのスクロールの停止、閉じた後のフォーカスの戻しだけを持つ
export function DialogFrame({ open, onClose, title, description, closeOnBackdrop, role, dismissible = true, children }: DialogFrameProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // 暗幕の上で押し始めたか。中の文字を選んだまま暗幕の上で離したときに閉じないようにする
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // 開いている間は、後ろのページのスクロールを止める。閉じたら元の値に戻す
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    return () => {
      root.style.overflow = overflow;
      if (dialog.open) dialog.close();
      // フォーカスがダイアログの中か body に残っているときだけ、開いた要素へ戻す。
      // 使う側が別の場所へフォーカスを移したときは、それを優先する
      const active = document.activeElement;
      const lost = !active || active === document.body || dialog.contains(active);
      if (lost && opener?.isConnected) opener.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      // Escキーやボタンで閉じたことを受け取り、使う側の open に伝える
      onCancel={event => {
        if (!dismissible) event.preventDefault();
      }}
      onClose={event => {
        if (!open) return;
        // Chrome は、利用者の操作を挟まずに続けて押されたEscキーの cancel を取り消せず、閉じてしまう。
        // 閉じられない間に閉じたときは、開き直して open との同期を保つ
        if (!dismissible) {
          event.currentTarget.showModal();
          return;
        }
        onClose();
      }}
      onPointerDown={event => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={event => {
        // 中身は内側の div が覆うので、<dialog> そのものに当たったクリックは暗幕を押したものになる
        const onBackdrop = pressedBackdrop.current && event.target === event.currentTarget;
        pressedBackdrop.current = false;
        if (closeOnBackdrop && onBackdrop) event.currentTarget.close();
      }}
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
