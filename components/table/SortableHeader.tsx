import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";
import { headerAlign } from "./align.js";

export type SortDirection = "ascending" | "descending" | "none";

export interface SortableHeaderProps {
  /** 列の名前 */
  children: string;
  /** 並べ替えの向き。並べ替えていない列は none */
  direction: SortDirection;
  /** 見出しを押したとき。次の向きは使う側で決める */
  onSort: () => void;
  /** 隠す列の条件や揃えだけに使う */
  className?: string;
}

const icons = { ascending: ArrowUpIcon, descending: ArrowDownIcon, none: ArrowUpDownIcon };

// 並べ替えのできる列の見出し。向きを矢印のアイコンと aria-sort で示す
export function SortableHeader({ children, direction, onSort, className }: SortableHeaderProps) {
  const Icon = icons[direction];
  return (
    <th
      scope="col"
      aria-sort={direction}
      className={cn("whitespace-nowrap px-2 py-0 text-sm font-medium leading-tight text-muted-foreground", headerAlign(className), className)}
    >
      <Button variant="muted" size="sm" onClick={onSort}>
        {children}
        <Icon aria-hidden="true" className="size-4" />
      </Button>
    </th>
  );
}
