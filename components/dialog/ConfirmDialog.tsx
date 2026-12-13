"use client";

import { useEffect, useRef, useState } from "react";
import { Banner } from "../banner/Banner.js";
import { Button } from "../button/Button.js";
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
   * 実行のボタンの色。既定の値はなく、必ず渡す（色の選び忘れを型で防ぐ）。
   * 取り消せない操作は danger、あとから取り消せる操作は primary にする
   */
  confirmVariant: "primary" | "danger";
  /**
   * 実行のボタンを押したとき。Promise を返すと、終わるまでダイアログを開いたまま実行のボタンを処理中にし、
   * 解決したら閉じる。reject したら閉じずに、Error の message をダイアログの中に出す
   */
  onConfirm: () => void | Promise<unknown>;
}

// reject の値が Error でないか、message が空のときに出す文
const fallbackError = "実行できませんでした。時間をおいてもう一度実行してください。";

// 実行する前の確認。暗幕を押しても閉じない（Escキーとキャンセルでは閉じる）。閉じるボタン（×）は置かない。
// 開いた直後のフォーカスはキャンセルに置き、実行のボタンには置かない（docs/components/dialog.md の禁止事項）
export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  pendingLabel = "処理中",
  confirmVariant,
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

  // 失敗したら、もう一度押せるように、末尾の実行のボタンへフォーカスを置く。
  // 開いたときのフォーカスはキャンセルのボタンにあり、クリックでボタンにフォーカスが移らないブラウザもあるため。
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
        {/* 処理中のキャンセルは押せなくする。Button の disabled は、disabled の属性ではなく aria-disabled を付けるので、
            キャンセルにあったフォーカスは外れない（ネイティブの disabled の属性にすると、フォーカスが外れて body に落ちる） */}
        <Button onClick={onClose} disabled={pending}>キャンセル</Button>
        <Button variant={confirmVariant} onClick={confirm} pending={pending} pendingLabel={pendingLabel}>
          {confirmLabel}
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
