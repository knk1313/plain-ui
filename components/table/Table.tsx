import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "../../lib/cn.js";
import { headerAlign } from "./align.js";

// 表。行と行の間は border-b の線で区切り、縞模様は付けない（docs/components/table.md の表）

export function Table({ className, ...props }: HTMLAttributes<HTMLTableElement>) {
  return <table className={cn("w-full border-collapse text-sm", className)} {...props} />;
}

export function TableHead(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className="bg-muted" {...props} />;
}

export function TableBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

export function TableRow(props: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className="border-b" {...props} />;
}

export interface TableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** 隠す列の条件（hidden @3xl:table-cell など）や、揃え（text-right）だけに使う */
  className?: string;
}

// 列の見出しは折り返さない
export function TableHeaderCell({ className, scope = "col", ...props }: TableHeaderCellProps) {
  return (
    <th
      scope={scope}
      className={cn("whitespace-nowrap px-4 py-2 text-sm font-medium leading-tight text-muted-foreground", headerAlign(className), className)}
      {...props}
    />
  );
}

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  /** 折り返す列の最小の幅（min-w-48）、短い値の whitespace-nowrap、揃え、隠す列の条件だけに使う */
  className?: string;
}

export function TableCell({ className, ...props }: TableCellProps) {
  return <td className={cn("px-4 py-2 leading-tight", className)} {...props} />;
}
