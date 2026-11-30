import { useEffect, useRef, useState, type InputHTMLAttributes, type KeyboardEvent } from "react";
import { SearchIcon, XIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";

export type SearchFieldSearchOn = "input" | "enter";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "className"
>;

export interface SearchFieldProps extends NativeInputProps {
  /** 確定した検索の語。URLのクエリ（`q`）から読んだ値を渡す */
  value: string;
  /** 検索の語が確定したときに、新しい語で呼ぶ。確定した語と同じなら呼ばない */
  onChange: (value: string) => void;
  /** 知らせる時機。input は入力のたびに delay だけ待って、enter は Enter キーで知らせる。省いたときは input */
  searchOn?: SearchFieldSearchOn;
  /** searchOn が input のときに、入力が止まってから知らせるまでのミリ秒。省いたときは 300 */
  delay?: number;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 一覧の上に置く検索欄。入力中の語は部品の中に持ち、確定した語だけを onChange で知らせる。
// URLの書き換えは使う側で行う（docs/list.md の「一覧の状態とURL」）
export function SearchField({
  value,
  onChange,
  searchOn = "input",
  delay = 300,
  className,
  disabled,
  onKeyDown,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // 最後に知らせた語。親から戻ってきた値で、その後の入力を上書きしないために使う
  const sentRef = useRef(value);
  const composingRef = useRef(false);
  const [draft, setDraft] = useState(value);
  const [prevValue, setPrevValue] = useState(value);

  // 戻るボタンのように、外から値が変わったときは、入力中の語をその値にそろえる。
  // 自分が知らせた語が戻ってきただけなら、その間に打った文字を消さない
  if (value !== prevValue) {
    setPrevValue(value);
    if (value !== sentRef.current) {
      setDraft(value);
      // 外から来た値を、知らせ済みの語として覚える。前に知らせた語をもう一度探したときに、同じ語として捨てないようにする
      sentRef.current = value;
    }
  }

  // 検索欄は見える名前を置かないことが多い。名前のないまま描いたときに、1回だけ知らせる（Button と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("SearchField: aria-label か aria-labelledby で名前を付ける");
  }, [unlabeled]);

  // 消えた後に、待っている知らせを残さない
  useEffect(() => () => clearTimeout(timerRef.current), []);

  const notify = (next: string) => {
    clearTimeout(timerRef.current);
    if (next === sentRef.current) return;
    sentRef.current = next;
    onChange(next);
  };

  const schedule = (next: string) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => notify(next), delay);
  };

  const clear = () => {
    setDraft("");
    notify("");
    // 消すボタンが消えてもフォーカスを失わないよう、入力欄へ戻す
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    // かな漢字の変換を確定する Enter と Esc では、検索しない
    if (event.nativeEvent.isComposing || composingRef.current) return;
    if (event.key === "Enter") {
      // フォームの送信でページを読み込み直さないよう、送信を止めてから知らせる
      event.preventDefault();
      notify(draft);
    } else if (event.key === "Escape" && draft !== "") {
      event.preventDefault();
      clear();
    }
  };

  const showClear = draft !== "" && !disabled;

  return (
    <div
      className={cn(
        "flex min-h-11 w-full items-center gap-2 rounded-md border border-input bg-background pl-4 text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50",
        // 消すボタンがないときは、Input と同じく右にもMの余白を取る
        showClear ? "" : "pr-4",
        className,
      )}
    >
      <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-icon" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        value={draft}
        disabled={disabled}
        onChange={event => {
          const next = event.target.value;
          setDraft(next);
          // 変換中の読みでは検索せず、確定してから待ち始める
          if (searchOn === "input" && !composingRef.current) schedule(next);
        }}
        onKeyDown={handleKeyDown}
        onCompositionStart={event => {
          composingRef.current = true;
          onCompositionStart?.(event);
        }}
        onCompositionEnd={event => {
          composingRef.current = false;
          if (searchOn === "input") schedule(event.currentTarget.value);
          onCompositionEnd?.(event);
        }}
        // ブラウザーの既定の消すボタンと飾りは隠し、部品の消すボタンだけを出す
        className="min-w-0 flex-1 self-stretch appearance-none bg-transparent py-2 text-base outline-none disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
        {...props}
      />
      {showClear && (
        // ボタンの高さ（44px）を枠の内側（42px）に収めるため、上下に1pxずつ枠へ重ねる
        <Button variant="ghost" size="icon" aria-label="検索語を消す" className="-my-px shrink-0" onClick={clear}>
          <XIcon aria-hidden="true" className="size-4" />
        </Button>
      )}
    </div>
  );
}
