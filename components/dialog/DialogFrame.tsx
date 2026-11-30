import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { CloseButton } from "../close-button/CloseButton.js";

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
  /**
   * false の間は、Escキー、暗幕、閉じるボタン（×）のどれでも閉じない。× は押せなくするが、フォーカスは外さない。
   * 確認のダイアログの処理中と、フォームのダイアログの送信中に使う
   */
  dismissible?: boolean;
  /** 右上に閉じるボタン（×）を置くか。フォームのダイアログには置き、確認のダイアログには置かない */
  closeButton?: boolean;
  children: ReactNode;
}

// ネイティブの <dialog> を showModal() で開く（docs/components.md の「ダイアログの作り方」）。
// 手前の層、暗幕、外の操作の無効化、Escキーで閉じることはブラウザに任せ、
// open との同期、暗幕を押したときの閉じ方、後ろのスクロールの停止、閉じた後のフォーカスの戻しだけを持つ
export function DialogFrame({
  open,
  onClose,
  title,
  description,
  closeOnBackdrop,
  role,
  dismissible = true,
  closeButton = false,
  children,
}: DialogFrameProps) {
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
        if (closeOnBackdrop && dismissible && onBackdrop) event.currentTarget.close();
      }}
      // 幅の上限と高さの上限はブラウザの既定（画面の幅と高さから余白を引いた値）に任せ、はみ出す分は中でスクロールする
      className="m-auto w-lg rounded-lg bg-popover p-0 text-popover-foreground shadow-lg backdrop:bg-overlay/50"
    >
      {/* 閉じるボタンは、見た目では見出しの右に置くが、DOM では中身の後ろに置く。
          showModal() は中の最初のフォーカスできる要素へフォーカスを移すので、前に置くと、
          フォームの最初の入力欄ではなく閉じるボタンにフォーカスが乗る。grid の配置で、見た目の位置だけを1行目に移す */}
      <div className={cn("grid gap-y-6 p-6", closeButton && "grid-cols-[minmax(0,1fr)_auto] gap-x-4")}>
        <div className="col-start-1 row-start-1 space-y-2">
          <h2 id={titleId} className="text-xl font-semibold leading-normal">{title}</h2>
          {description && <p id={descriptionId} className="leading-relaxed">{description}</p>}
        </div>
        <div className="col-span-full space-y-6">{children}</div>
        {closeButton && (
          // 見出しの1行の高さ（h-lh）の中で中央に揃え、44pxの押せる範囲は上下にはみ出させる。
          // 右は、アイコンを見出しの左の余白と近い位置に寄せる
          <div className="col-start-2 row-start-1 -mr-2 flex h-lh items-center text-xl leading-normal">
            {/* 閉じられない間は、disabled ではなく aria-disabled にし、押しても何もしない。
                disabled にすると、× にあったフォーカスが外れ、画面の先頭に飛ぶ（Button の pending と同じ作り） */}
            <CloseButton
              aria-disabled={!dismissible || undefined}
              onClick={() => {
                if (dismissible) onClose();
              }}
            />
          </div>
        )}
      </div>
    </dialog>
  );
}
