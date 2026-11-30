import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";

export interface EmptyStateProps {
  /** 状況の文（例：まだドキュメントがありません。） */
  message: string;
  /** 次の操作のボタンの文言 */
  actionLabel: string;
  onAction: () => void;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 取得は成功したが、表示する項目が0件のとき。取得の失敗には ErrorState を使う
export function EmptyState({ message, actionLabel, onAction, className }: EmptyStateProps) {
  return (
    <div className={cn("space-y-4 text-center", className)}>
      <p>{message}</p>
      <Button onClick={onAction}>{actionLabel}</Button>
    </div>
  );
}
