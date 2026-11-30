import { ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface BreadcrumbItem {
  label: string;
  /** 今のページ（末尾）では省く */
  href?: string;
}

export interface BreadcrumbProps {
  /** ページの階層に沿った項目。開閉だけに使うグループの名前は入れない */
  items: BreadcrumbItem[];
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="パンくずリスト" className={className}>
      <ol className="flex flex-wrap items-center gap-2 text-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-2">
              {last || !item.href ? (
                <span aria-current={last ? "page" : undefined} className={cn("text-trim", last ? "text-foreground" : "text-muted-foreground")}>
                  {item.label}
                </span>
              ) : (
                <a href={item.href} className="text-trim rounded-sm text-interactive-text outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {item.label}
                </a>
              )}
              {!last && <ChevronRightIcon aria-hidden="true" className="size-4 text-icon" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
