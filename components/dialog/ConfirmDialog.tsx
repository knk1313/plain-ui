import { useEffect, useRef, useState } from "react";
import { Banner } from "../banner/Banner.js";
import { Button } from "../button/Button.js";
import { Spinner } from "../spinner/Spinner.js";
import { DialogFrame } from "./DialogFrame.js";

export interface ConfirmDialogProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、キャンセル、実行が終わったときに閉じる。open を false にする */
  onClose: () => void;
  /** 対象と操作（例：このドキュメントを完全に削除しますか？） */
  title: string;
  /** 操作の結果。元に戻せないなら、そのことを書く */
  description: string;
  /** 実行のボタンの文言（例：完全に削除する） */
  confirmLabel: string;
  /** 処理中の実行のボタンの文言（例：削除中）。省いたときは「処理中」 */
  pendingLabel?: string;
  /**
   * 実行のボタンの色。省いたときは danger。
   * 取り消せない操作は danger、あとから取り消せる操作は primary にする
   */
  confirmVariant?: "primary" | "danger";
  /**
   * 実行のボタンを押したとき。Promise を返すと、終わるまでダイアログを開いたまま実行のボタンを処理中にし、
   * 解決したら閉じる。reject したら閉じずに、Error の message をダイアログの中に出す
   */
  onConfirm: () => void | Promise<unknown>;
}

// reject の値が Error でないか、message が空のときに出す文
const fallbackError = "実行できませんでした。時間をおいてもう一度お試しください。";

// 実行する前の確認。暗幕を押しても閉じない（Escキーとキャンセルでは閉じる）。
// 開いた直後のフォーカスはキャンセルに置き、実行のボタンには置かない（docs/components.md の禁止事項）
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pendingLabel = "処理中",
  confirmVariant = "danger",
  onConfirm,
}: ConfirmDialogProps) {
  const actionsRef = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // state の更新を待たずに、続けて押されたときの二重の実行を防ぐ
  const pendingRef = useRef(false);

  // React の autoFocus は DOM に autofocus の属性を書かず、閉じた <dialog> の中では効かない。
  // 子の DialogFrame の effect で showModal() した後に、先頭のキャンセルへフォーカスを移す。
  // 開き直したときは、前回の失敗の理由を消す
  useEffect(() => {
    if (!open) return;
    setError(null);
    actionsRef.current?.querySelector("button")?.focus();
  }, [open]);

  // 押せなくなったボタンからはフォーカスが外れる。失敗して押せるように戻したら、末尾の実行のボタンへ戻す。
  // Button は ref を受け取らない（React 18 にも対応するため）ので、並びの末尾から探す
  useEffect(() => {
    if (error !== null) actionsRef.current?.querySelector<HTMLButtonElement>("button:last-child")?.focus();
  }, [error]);

  async function confirm() {
    if (pendingRef.current) return;
    setError(null);
    let result: void | Promise<unknown>;
    try {
      result = onConfirm();
    } catch (thrown) {
      setError(messageOf(thrown));
      return;
    }
    if (!isPromise(result)) {
      onClose();
      return;
    }
    pendingRef.current = true;
    setPending(true);
    try {
      await result;
      onClose();
    } catch (thrown) {
      setError(messageOf(thrown));
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      role="alertdialog"
      closeOnBackdrop={false}
      dismissible={!pending}
    >
      {error !== null && <Banner variant="danger">{error}</Banner>}
      <div ref={actionsRef} className="flex flex-wrap justify-end gap-2">
        <Button onClick={onClose} disabled={pending}>キャンセル</Button>
        <Button variant={confirmVariant} onClick={confirm} disabled={pending} aria-busy={pending || undefined}>
          {/* 文言が変わってもボタンの幅を変えないように、2つの文言を重ね、使わないほうを見えなくする（docs/interaction.md の INTERACTION-014） */}
          <span className="grid">
            <span className={pending ? "invisible col-start-1 row-start-1" : "col-start-1 row-start-1"} aria-hidden={pending || undefined}>
              <span className="text-trim">{confirmLabel}</span>
            </span>
            <span
              className={pending ? "col-start-1 row-start-1 flex items-center justify-center gap-2" : "invisible col-start-1 row-start-1 flex items-center justify-center gap-2"}
              aria-hidden={!pending || undefined}
            >
              <Spinner />
              <span className="text-trim">{pendingLabel}</span>
            </span>
          </span>
        </Button>
      </div>
    </DialogFrame>
  );
}

function isPromise(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as PromiseLike<unknown> | undefined)?.then === "function";
}

function messageOf(thrown: unknown): string {
  return thrown instanceof Error && thrown.message ? thrown.message : fallbackError;
}
