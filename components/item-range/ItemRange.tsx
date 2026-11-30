import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";

export interface ItemRangeProps {
  /** 全体の件数 */
  total: number;
  /** 今のページ。1から数える */
  page: number;
  /** 1ページに見せる件数 */
  pageSize: number;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 一覧の上に置く、全体の件数と今のページで見せている範囲（「1,234件中 51〜100件」、docs/list.md）。
// 全体が1ページに収まるときと、今のページに見せる項目がないときは、範囲を書かず件数だけにする
export function ItemRange({ total, page, pageSize, className }: ItemRangeProps) {
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const text =
    total <= pageSize || from < 1 || from > total
      ? `${formatNumber(total)}件`
      : `${formatNumber(total)}件中 ${formatNumber(from)}〜${formatNumber(to)}件`;
  return <p className={cn("text-sm text-muted-foreground", className)}>{text}</p>;
}
