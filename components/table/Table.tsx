import { forwardRef, type HTMLAttributes, type TdHTMLAttributes, type ThHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { headerAlign } from "./align.js";

// 表。行と行の間は border-b の線で区切り、縞模様は付けない（docs/components/table.md の表）。
// どの部品も、ref はそれぞれの要素（table、thead、tbody、tr、th、td）に渡す。
// React 18 でも ref を受け取れるように、forwardRef で包む（LinkButton と同じ形）

export const Table = forwardRef<HTMLTableElement, HTMLAttributes<HTMLTableElement>>(function Table({ className, ...props }, ref) {
  return <table ref={ref} className={cn("w-full border-collapse text-sm", className)} {...props} />;
});

export const TableHead = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(function TableHead(props, ref) {
  return <thead ref={ref} className="bg-muted" {...props} />;
});

export const TableBody = forwardRef<HTMLTableSectionElement, HTMLAttributes<HTMLTableSectionElement>>(function TableBody(props, ref) {
  return <tbody ref={ref} {...props} />;
});

export const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(function TableRow(props, ref) {
  return <tr ref={ref} className="border-b" {...props} />;
});

export interface TableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** 隠す列の条件（hidden @3xl:table-cell など）や、揃え（text-right）だけに使う */
  className?: string;
}

// 列の見出しは折り返さない
export const TableHeaderCell = forwardRef<HTMLTableCellElement, TableHeaderCellProps>(function TableHeaderCell(
  { className, scope = "col", ...props },
  ref,
) {
  return (
    <th
      ref={ref}
      scope={scope}
      className={cn("whitespace-nowrap px-4 py-2 text-sm font-medium leading-tight text-muted-foreground", headerAlign(className), className)}
      {...props}
    />
  );
});

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  /** 折り返す列の最小の幅（min-w-48）、短い値の whitespace-nowrap、揃え、隠す列の条件だけに使う */
  className?: string;
}

export const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(function TableCell({ className, ...props }, ref) {
  return <td ref={ref} className={cn("px-4 py-2 leading-tight", className)} {...props} />;
});
