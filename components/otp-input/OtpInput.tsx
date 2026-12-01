import { useEffect, useRef, useState, type ClipboardEvent, type InputHTMLAttributes, type SyntheticEvent } from "react";
import { cn } from "../../lib/cn.js";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "className" | "maxLength" | "inputMode" | "autoComplete" | "children"
>;

export interface OtpInputProps extends NativeInputProps {
  /** 入力した確認のコード。半角の数字だけの文字列で、桁数より長くならない */
  value: string;
  /** 値が変わったときに、半角の数字だけに直した値で呼ぶ */
  onChange: (value: string) => void;
  /** 桁数。省いたときは 6 */
  length?: number;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 全角の数字を半角に直し、数字のほかの文字（空白、ハイフンなど）を外して、桁数で切る
function toDigits(text: string, length: number) {
  return text
    .replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xfee0))
    .replace(/\D/g, "")
    .slice(0, length);
}

// 確認のコードを、1桁ずつの枠で見せる入力欄。
// 実体は1つの <input> にし、見た目の枠をその上に重ねる。読み上げでは1つの入力欄になり、
// 貼り付けとワンタイムコードの自動入力（autocomplete="one-time-code"）が、ネイティブのまま全桁に入る。
// 入力欄の文字は透明にし、桁ごとの数字は、読み上げから外した見た目の枠に描く
export function OtpInput({
  value,
  onChange,
  length = 6,
  className,
  disabled,
  onSelect,
  onPaste,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: OtpInputProps) {
  // 変換中の文字。変換を確定するまでは値を直さず、確定してから半角の数字に直して知らせる
  const [draft, setDraft] = useState<string | null>(null);
  const composingRef = useRef(false);

  // 見える名前のないまま描いたときに、1回だけ知らせる（SearchField と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("OtpInput: Field で包むか、aria-label か aria-labelledby で名前を付ける");
  }, [unlabeled]);

  const commit = (text: string) => {
    setDraft(null);
    const next = toDigits(text, length);
    if (next !== value) onChange(next);
  };

  // 入力と削除は、いつも末尾で行う。桁の途中に文字が入って、後ろの桁がずれないようにする。
  // すべてを選んだとき（Ctrl+A）だけは選んだままにし、打つと全桁を入れ替えられるようにする
  const handleSelect = (event: SyntheticEvent<HTMLInputElement>) => {
    onSelect?.(event);
    const input = event.currentTarget;
    const end = input.value.length;
    const all = input.selectionStart === 0 && input.selectionEnd === end;
    if (!composingRef.current && !all && (input.selectionStart !== end || input.selectionEnd !== end)) {
      input.setSelectionRange(end, end);
    }
  };

  // 全桁のコードを貼り付けたときは、入っている桁を入れ替える。貼り付けそのものはブラウザに任せ、input のイベントで知らせる
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented) return;
    if (toDigits(event.clipboardData.getData("text"), length).length === length) event.currentTarget.select();
  };

  const shown = draft === null ? value : toDigits(draft, length);
  // フォーカスがあるときに輪を付ける枠。次に入る桁で、全桁が入ったら最後の桁
  const active = Math.min(shown.length, length - 1);

  return (
    <div
      className={cn(
        "group relative flex w-fit max-w-full has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className,
      )}
    >
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        value={draft ?? value}
        disabled={disabled}
        onChange={event => {
          if (composingRef.current) setDraft(event.target.value);
          else commit(event.target.value);
        }}
        onSelect={handleSelect}
        onPaste={handlePaste}
        onCompositionStart={event => {
          composingRef.current = true;
          onCompositionStart?.(event);
        }}
        onCompositionEnd={event => {
          composingRef.current = false;
          commit(event.currentTarget.value);
          onCompositionEnd?.(event);
        }}
        // 枠の並び全体を押せる範囲にする。文字、カーソル、選んだ範囲の色は透明にし、枠の数字だけを見せる
        className="absolute inset-0 cursor-text appearance-none bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        {...props}
      />
      {/* 枠は入力欄の後ろに置いて上に描く。ブラウザの自動入力の背景色が枠を隠さないようにする。押した操作は下の入力欄に通す */}
      <div aria-hidden="true" className="pointer-events-none relative flex min-w-0 gap-2">
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            className={cn(
              // 枠は Input と同じ高さ（44px）、角の丸み、枠線にする。狭い画面では幅だけを縮める
              "flex h-11 w-11 min-w-0 shrink items-center justify-center rounded-md border border-input bg-background text-base text-foreground group-has-[input[aria-invalid=true]]:border-danger-icon",
              index === active && "group-has-[input:focus-visible]:ring-2 group-has-[input:focus-visible]:ring-ring",
            )}
          >
            {/* 数字の字の箱で中央にそろえる（LAYOUT-033）。行の箱のままだと、字が中央より下に描かれる */}
            <span className="text-trim">{shown[index]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
