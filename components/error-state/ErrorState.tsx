import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";

export interface ErrorStateProps {
  /** 状況の文。省いたときは、時間をおいて読み込み直すように書く */
  message?: string;
  onRetry: () => void;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 取得に失敗したとき。状況の文と、もう一度読み込むボタンを組で置く
export function ErrorState({ message = "読み込めませんでした。時間をおいてもう一度読み込んでください。", onRetry, className }: ErrorStateProps) {
  return (
    <div role="alert" className={cn("space-y-4 text-center", className)}>
      <p>{message}</p>
      <Button onClick={onRetry}>もう一度読み込む</Button>
    </div>
  );
}
