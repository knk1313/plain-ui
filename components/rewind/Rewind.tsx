"use client";

import { useEffect, useRef, useState } from "react";
import { HistoryIcon } from "lucide-react";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import { Dialog } from "../dialog/Dialog.js";
import { cn } from "../../lib/cn.js";

/** 戻れる地点（チェックポイント） */
export interface Checkpoint {
  /** 全体で重ならない文字列 */
  id: string;
  /** 地点の名前（「ログイン画面を作った」） */
  label: string;
  /** 時刻などの補足（「10:42」） */
  time?: string;
  /** 戻したときに何が元に戻るかの説明（「3ファイルの変更が取り消されます」） */
  effect?: string;
}

export interface RewindProps {
  /** 古い順に並べたチェックポイント。最後のものが、いまの位置の候補 */
  checkpoints: Checkpoint[];
  /** いまの位置の id。使う側で持つ。戻した後に、使う側が変える */
  currentId: string;
  /**
   * 確認のダイアログで「戻す」を押したときに呼ぶ。実際の状態の復元は、使う側で行う。
   * Promise を返すと、終わるまで確認のダイアログを閉じず、ボタンを処理中にする。失敗したら throw し、ダイアログを残す
   */
  onRewind: (id: string) => void | Promise<void>;
  /** 戻せないとき（実行中など）に true。押せない理由は、近くに書く */
  disabled?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 履歴の一覧（見るだけ）と、実際の状態の復元（確認を通す）を分ける。一覧で選んでも何も変わらず、
// 「ここに戻す」を押して、確認のダイアログで「戻す」を押したときだけ onRewind を呼ぶ（docs/components/rewind.md）
export function Rewind({ checkpoints, currentId, onRewind, disabled = false, className }: RewindProps) {
  const [targetId, setTargetId] = useState<string | undefined>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const currentRowRef = useRef<HTMLLIElement>(null);
  // 戻した地点の id。使う側が currentId を変えるまで覚えておく
  const rewoundId = useRef<string | null>(null);
  const currentIndex = checkpoints.findIndex(c => c.id === currentId);
  const target = checkpoints.find(c => c.id === targetId);
  const targetIndex = checkpoints.findIndex(c => c.id === targetId);
  // 戻すと、その後の履歴が見えなくなる件数（いまの位置までの件数）
  const discarded = targetIndex >= 0 && currentIndex > targetIndex ? currentIndex - targetIndex : 0;

  // 戻すと、押した「ここに戻す」が「現在」に替わって消え、ダイアログを閉じたときのフォーカスの戻し先がなくなる。
  // フォーカスがどこにもないときだけ、戻した地点の行へ移す（docs/a11y.md の A11Y-006）
  useEffect(() => {
    if (targetId !== undefined || rewoundId.current !== currentId) return;
    rewoundId.current = null;
    const active = document.activeElement;
    if (!active || active === document.body) currentRowRef.current?.focus();
  }, [targetId, currentId]);

  if (checkpoints.length === 0) return <p className={cn("text-sm text-muted-foreground", className)}>戻れる地点はありません。</p>;

  const open = (id: string) => {
    // 前に開いたときの失敗を、別の地点の確認に残さない
    setError(false);
    setTargetId(id);
  };

  const confirm = async () => {
    if (!target) return;
    setPending(true);
    setError(false);
    try {
      await onRewind(target.id);
      rewoundId.current = target.id;
      setTargetId(undefined);
    } catch {
      // 失敗したときは、ダイアログを残して、もう一度押せるようにする
      setError(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={className}>
      <ol aria-label="履歴" className="divide-y rounded-lg border">
        {checkpoints.map((checkpoint, i) => {
          const current = checkpoint.id === currentId;
          // いまより後ろの地点は「やり直し」の対象にならない（未来の履歴は戻す先ではない）
          const canRewind = !current && i < currentIndex;
          return (
            <li
              key={checkpoint.id}
              ref={current ? currentRowRef : undefined}
              // 戻した後のフォーカスを受ける。Tab キーでは止まらない
              tabIndex={current ? -1 : undefined}
              aria-current={current ? "step" : undefined}
              className="flex items-start gap-4 px-4 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <span className="flex h-lh shrink-0 items-center"><HistoryIcon aria-hidden="true" className="size-4 text-icon" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{checkpoint.label}</p>
                {checkpoint.time && <p className="text-xs text-muted-foreground">{checkpoint.time}</p>}
              </div>
              {current ? (
                <span className="self-center"><Badge variant="info">現在</Badge></span>
              ) : canRewind ? (
                <Button size="sm" className="self-center" disabled={disabled} onClick={() => open(checkpoint.id)}>
                  ここに戻す
                </Button>
              ) : null}
            </li>
          );
        })}
      </ol>
      <Dialog open={target !== undefined} onClose={() => setTargetId(undefined)} title="この地点に戻しますか" pending={pending}>
        {close => (
          <div className="space-y-4">
            <p className="text-sm">「{target?.label}」の時点に戻します。</p>
            {target?.effect && <p className="text-sm text-muted-foreground">{target.effect}</p>}
            {discarded > 0 && <p className="text-sm text-danger-text">以降の{discarded}件の履歴は、戻すと表示されなくなります。</p>}
            {error && <p role="alert" className="text-sm text-danger-text">戻せませんでした。もう一度試してください。</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={close}>やめる</Button>
              <Button variant="primary" pending={pending} pendingLabel="戻しています" onClick={confirm}>戻す</Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
