import type { SelectHTMLAttributes } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

// 複数を選ぶ形（multiple）と、リストを広げて見せる形（size）は、見た目が別物になるので受け取らない
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "multiple" | "size"> {
  /** 外側の配置（余白と幅）だけに使う。select ではなく、矢印のアイコンを含む外側の要素に付く */
  className?: string;
}

// 決まった選択肢から1つを選ぶ入力欄。ネイティブの <select> のまま使い、キーボードと読み上げはブラウザーに任せる。
// 閉じた状態の見た目（枠線、高さ、角の丸み、フォーカス、エラー）は Input とそろえ、右端の矢印はアイコンで描く。
// appearance: base-select に対応するブラウザーでだけ、開いたリストの見た目も変える。対応しないブラウザーでは、
// 開いたリストはOSの既定のまま（docs/components.md の「セレクト」）
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className={cn("relative", className)}>
      <select
        className={cn(
          // 閉じた状態。右の余白は、矢印（right-2、size-4）との間をSだけ空ける
          "peer block min-h-11 w-full appearance-none truncate rounded-md border border-input bg-background py-2 pl-4 pr-8 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger-icon",
          // base-select に対応するときだけ。ブラウザーの矢印（::picker-icon）は消し、下の自作のアイコンにそろえる。
          // 選んだ値の文字は内側の要素に入り、truncate の省略記号が効かないので、長い文字は矢印の手前（内容の箱の端）で切る
          "supports-[appearance:base-select]:[appearance:base-select] supports-[appearance:base-select]:[&::picker-icon]:hidden supports-[appearance:base-select]:overflow-clip supports-[appearance:base-select]:[overflow-clip-margin:content-box]",
          // 開いたリスト（::picker(select)）は、メニューと同じ面にする。手前の層に出るので z- は付けない
          "supports-[appearance:base-select]:[&::picker(select)]:[appearance:base-select] supports-[appearance:base-select]:[&::picker(select)]:my-1 supports-[appearance:base-select]:[&::picker(select)]:rounded-lg supports-[appearance:base-select]:[&::picker(select)]:border supports-[appearance:base-select]:[&::picker(select)]:border-border supports-[appearance:base-select]:[&::picker(select)]:bg-popover supports-[appearance:base-select]:[&::picker(select)]:p-1 supports-[appearance:base-select]:[&::picker(select)]:text-popover-foreground supports-[appearance:base-select]:[&::picker(select)]:shadow-md",
          // 選択肢は、メニューの項目と同じ高さ、余白、角の丸み、押したときの面にする
          "supports-[appearance:base-select]:[&_option]:flex supports-[appearance:base-select]:[&_option]:min-h-11 supports-[appearance:base-select]:[&_option]:items-center supports-[appearance:base-select]:[&_option]:gap-2 supports-[appearance:base-select]:[&_option]:rounded-md supports-[appearance:base-select]:[&_option]:px-4 supports-[appearance:base-select]:[&_option]:outline-none supports-[appearance:base-select]:[&_option:hover]:bg-secondary supports-[appearance:base-select]:[&_option:focus-visible]:bg-secondary supports-[appearance:base-select]:[&_option:disabled]:opacity-50",
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-icon peer-disabled:opacity-50"
      />
    </div>
  );
}
