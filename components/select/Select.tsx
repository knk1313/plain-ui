import type { SelectHTMLAttributes } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { inputClassName } from "../input/inputStyle.js";

// 複数を選ぶ形（multiple）と、リストを広げて見せる形（size）は、見た目が別物になるので受け取らない
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "multiple" | "size"> {
  /** 外側の配置（余白と幅）だけに使う。select ではなく、矢印のアイコンを含む外側の要素に付く */
  className?: string;
  /**
   * まだ選んでいないときに出す文字（例：「選択してください」）。渡すと、選べない空の選択肢（value=""）を先頭に置く。
   * value も defaultValue も渡さないときは、この空の選択肢を選んだ状態で始める
   */
  placeholder?: string;
}

// 決まった選択肢から1つを選ぶ入力欄。ネイティブの <select> のまま使い、キーボードと読み上げはブラウザーに任せる。
// 閉じた状態の見た目（枠線、高さ、角の丸み、フォーカス、エラー）は inputStyle.ts の picker の形で Input とそろえ、右端の矢印はアイコンで描く。
// appearance: base-select に対応するブラウザーでだけ、開いたリストの見た目も変える。対応しないブラウザーでは、
// 開いたリストはOSの既定のまま（docs/components/select.md の「セレクト」）
//
// placeholder を渡すと、先頭に <option value="" disabled> を置く。required のときは、この空の選択肢が選ばれたままだと
// ブラウザーの検査で未入力になる（placeholder label option）。disabled なので、一度選んだ後に空へ戻すことはできない。
// 選ばないことを許す項目は、placeholder ではなく「指定しない」のような選べる選択肢を置く（docs/components/select.md の「セレクト」）
export function Select({ className, children, placeholder, ...props }: SelectProps) {
  // ブラウザーは、選ばれた選択肢がないと、先頭の押せる選択肢を選ぶ。空の選択肢は disabled なので、
  // 値の指定がないときは defaultValue に "" を渡し、空の選択肢を選んだ状態で始める
  const initial = placeholder !== undefined && props.value === undefined && props.defaultValue === undefined ? { defaultValue: "" } : {};
  return (
    <div className={cn("relative", className)}>
      <select
        className={inputClassName(
          "picker",
          cn(
            // 閉じた状態。peer は右端の矢印を無効のときに薄くするため
            "peer appearance-none",
            // 空の選択肢（placeholder）を選んでいる間は、選んだ値と見分けられるよう、文字を muted-foreground にする。
            // 開いたリストの選択肢は select の色を受け継ぐので、文字の色を戻す（base-select では下で popover-foreground にする）
            "[&:has(option[data-placeholder]:checked)]:text-muted-foreground not-supports-[appearance:base-select]:[&_option]:text-foreground",
            // base-select に対応するときだけ。ブラウザーの矢印（::picker-icon）は消し、下の自作のアイコンにそろえる。
            // 選んだ値の文字は内側の要素に入り、truncate の省略記号が効かないので、長い文字は矢印の手前（内容の箱の端）で切る
            "supports-[appearance:base-select]:[appearance:base-select] supports-[appearance:base-select]:[&::picker-icon]:hidden supports-[appearance:base-select]:overflow-clip supports-[appearance:base-select]:[overflow-clip-margin:content-box]",
            // 開いたリスト（::picker(select)）は、メニューと同じ面にする。手前の層に出るので z- は付けない
            "supports-[appearance:base-select]:[&::picker(select)]:[appearance:base-select] supports-[appearance:base-select]:[&::picker(select)]:my-1 supports-[appearance:base-select]:[&::picker(select)]:rounded-lg supports-[appearance:base-select]:[&::picker(select)]:border supports-[appearance:base-select]:[&::picker(select)]:border-border supports-[appearance:base-select]:[&::picker(select)]:bg-popover supports-[appearance:base-select]:[&::picker(select)]:p-1 supports-[appearance:base-select]:[&::picker(select)]:text-popover-foreground supports-[appearance:base-select]:[&::picker(select)]:shadow-md",
            // 長い選択肢で、リストが画面の幅を超えて外に出ないよう、幅の上限を画面の幅から左右の余白を引いた長さに合わせ、選択肢の文字は折り返す
            "supports-[appearance:base-select]:[&::picker(select)]:max-w-[calc(100vw-2rem)] supports-[appearance:base-select]:[&_option]:[white-space:normal] supports-[appearance:base-select]:[&_option]:[overflow-wrap:anywhere]",
            // 選択肢は、メニューの項目と同じ高さ、余白、角の丸み、押したときの面にする
            "supports-[appearance:base-select]:[&_option]:text-popover-foreground supports-[appearance:base-select]:[&_option]:flex supports-[appearance:base-select]:[&_option]:min-h-11 supports-[appearance:base-select]:[&_option]:items-center supports-[appearance:base-select]:[&_option]:gap-2 supports-[appearance:base-select]:[&_option]:rounded-md supports-[appearance:base-select]:[&_option]:px-4 supports-[appearance:base-select]:[&_option]:outline-none supports-[appearance:base-select]:[&_option:hover]:bg-secondary supports-[appearance:base-select]:[&_option:focus-visible]:bg-secondary supports-[appearance:base-select]:[&_option:disabled]:opacity-50",
          ),
        )}
        {...initial}
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled data-placeholder="">
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-icon peer-disabled:opacity-50"
      />
    </div>
  );
}
