import type { HTMLAttributes, ReactNode } from "react";
import { XIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

// 外すボタンを付けるときは、onRemove と removeLabel を必ず両方渡す。片方だけを型で防ぐ
type RemoveProps =
  | {
      /** 外すボタンを押したときに呼ぶ。チップを消すのは使う側で、消した後のフォーカスの移し先も使う側で決める */
      onRemove: () => void;
      /** 外すボタンの読み上げの名前。何を外すかを含める（例：「「状態：共有中」の絞り込みを外す」） */
      removeLabel: string;
      /** 外すボタンの tabIndex。TagGroup が roving tabindex に使う（Tabキーで止まるのを1つにする）。ふだんは省く */
      removeTabIndex?: 0 | -1;
    }
  | { onRemove?: undefined; removeLabel?: undefined; removeTabIndex?: undefined };

export type ChipProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> &
  RemoveProps & {
    /** チップの文字。絞り込みなら「状態：共有中」のように、項目と値を書く */
    children: ReactNode;
    /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
    className?: string;
  };

// 使う人が選んだ条件や、付けたタグを示す（状態を示すだけで押せないものは Badge）。
// 高さは32px（Button の sm と同じ）、角は rounded-md。外すボタンは見た目を24px（rounded-sm）にし、
// 押せる範囲は、見えない ::after を周りに10pxずつ広げて44×44pxにする（docs/layout/hit-area.md の押せる範囲）。
// CloseButton（44px）を入れると、チップの高さが44pxになり、並べたときに一覧の上を広く取るため、使わない
export function Chip({ children, onRemove, removeLabel, removeTabIndex, className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 max-w-full items-center gap-1 rounded-md border bg-background text-sm text-foreground",
        onRemove ? "pr-1 pl-2" : "px-2",
        className,
      )}
      {...props}
    >
      {/* 文字の箱そのものを text-trim で切り詰め、items-center で外すボタンと中央をそろえる。
          内側の行の箱で切り詰めると、書体によって行の中央と字の中央がずれる。
          overflow-x-clip にして、切り詰めた箱の上下で字の形を切らない */}
      <span className="min-w-0 overflow-x-clip text-ellipsis whitespace-nowrap text-trim">{children}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel}
          tabIndex={removeTabIndex}
          onClick={onRemove}
          className="relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground outline-none after:absolute after:-inset-2.5 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon aria-hidden="true" className="size-4" />
        </button>
      )}
    </span>
  );
}
