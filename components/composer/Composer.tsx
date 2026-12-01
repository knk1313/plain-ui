import { useEffect, useRef, type FormEvent, type KeyboardEvent, type ReactNode, type TextareaHTMLAttributes } from "react";
import { ArrowUpIcon, SquareIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Textarea } from "../textarea/Textarea.js";
import { cn } from "../../lib/cn.js";

type NativeTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "defaultValue" | "onChange" | "onSubmit" | "className" | "rows"
>;

export interface ComposerProps extends NativeTextareaProps {
  /** 入力中の文章 */
  value: string;
  /** 入力のたびに、新しい文章で呼ぶ */
  onChange: (value: string) => void;
  /** 送信するときに、入力中の文章で呼ぶ。空白だけのときと、生成中は呼ばない。入力欄を空にするのは使う側で行う */
  onSubmit: (value: string) => void;
  /** 送信した後の返答を生成している間は true。送信のボタンを「生成を止める」のボタンに替え、Enter でも送らない */
  generating?: boolean;
  /** 「生成を止める」のボタンを押したときに呼ぶ。generating を渡すときは必ず渡す */
  onStop?: () => void;
  /** 入力欄の上に置く内容（添付したファイルのチップなど） */
  above?: ReactNode;
  /** 入力欄の横、送信のボタンの前に置く内容（添付するボタン、パネルを開くボタンなど）。狭い画面では、送信のボタンの上に縦に並ぶ。アイコンだけの44pxのボタンを置く */
  beside?: ReactNode;
  /** 入力欄と送信のボタンの下に置く内容（送信できない理由など、送信の操作全体への知らせ）。添付ごとの状態は above に置く */
  below?: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// field-sizing に対応しないブラウザで、行の数に合わせて伸ばすときの最小と最大の行数。
// 最大の8行は、Textarea の最大の高さ（max-h-60、240px）に収まる行数（26px × 8 + 上下の余白と枠線）
const MIN_ROWS = 3;
const MAX_ROWS = 8;

// AI やチャットに送る文章の入力欄。Enter で送信し、Shift+Enter で改行する。
// 文章は使う側で持ち（value と onChange）、送信と生成を止める処理も使う側で行う
export function Composer({
  value,
  onChange,
  onSubmit,
  generating = false,
  onStop,
  above,
  beside,
  below,
  className,
  disabled,
  onKeyDown,
  ...props
}: ComposerProps) {
  // Textarea は ref を受け取らないため、空で押したときにフォーカスを移す先は、フォームの中から探す
  const formRef = useRef<HTMLFormElement>(null);

  // 入力欄は見える名前を置かないことが多い。名前のないまま描いたときに、1回だけ知らせる（SearchField と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("Composer: aria-label か aria-labelledby で入力欄に名前を付ける");
  }, [unlabeled]);

  // 送信のボタンと Enter キーの両方から呼ぶ。空白だけのとき、生成中、押せないときは送らない
  const send = () => {
    if (disabled || generating) return;
    if (value.trim() === "") {
      // 押せるままにして、押したときは入力する場所へフォーカスを移す（docs/interaction/states.md の押せない状態）
      formRef.current?.querySelector("textarea")?.focus();
      return;
    }
    onSubmit(value);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // ページを読み込み直さないように、フォームの送信を止めてから送る
    event.preventDefault();
    send();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key !== "Enter" || event.shiftKey) return;
    // かな漢字の変換を確定する Enter では送らない。Safari は変換を確定した直後の keydown で
    // isComposing を false にするため、変換中のキーを示す keyCode 229 でも見分ける（COMPONENTS-065）
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    // 改行を入れずに送る。生成中と空のときも、Enter で改行は入れない
    event.preventDefault();
    send();
  };

  // field-sizing に対応しないブラウザでも、行の数に合わせて伸ばす。対応するブラウザでは、高さは入力に合わせて決まる
  const lines = value.split("\n").length;
  const rows = Math.min(Math.max(lines, MIN_ROWS), MAX_ROWS);

  return (
    <form ref={formRef} className={cn("flex flex-col gap-2", className)} onSubmit={handleSubmit}>
      {above}
      <div className="flex items-end gap-2">
        <Textarea
          rows={rows}
          enterKeyHint="send"
          value={value}
          disabled={disabled}
          onChange={event => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1"
          {...props}
        />
        {/* 狭い画面（640px未満）では、入力欄の右に、添付などのボタンの下へ送信のボタンを縦に並べる。
            どのボタンもアイコンだけにして、同じ44px四方にそろえる。広い画面では、横に並べて送信は文字で示す */}
        <div className="flex shrink-0 flex-col items-center justify-end gap-2 sm:flex-row">
          {beside}
          {/* 送信と生成を止めるは、同じボタンの文言と働きを替える。押したボタンからフォーカスを外さないためである。
              文言が替わっても幅を変えないように、2つの文言を重ね、使わないほうを見えなくする（INTERACTION-014 と同じ形）。
              狭い画面では文言を見えなくして（読み上げには残す）、アイコンで示す */}
          <Button
            type={generating ? "button" : "submit"}
            variant="primary"
            disabled={disabled}
            onClick={generating ? onStop : undefined}
            className="max-sm:size-11 max-sm:p-0"
          >
            <span className="grid justify-items-center">
              <span className={cn("col-start-1 row-start-1 flex items-center", generating && "invisible")} aria-hidden={generating || undefined}>
                <ArrowUpIcon aria-hidden="true" className="size-4 text-primary-icon sm:hidden" />
                <span className="text-trim max-sm:sr-only">送信する</span>
              </span>
              <span className={cn("col-start-1 row-start-1 flex items-center", !generating && "invisible")} aria-hidden={!generating || undefined}>
                <SquareIcon aria-hidden="true" className="size-4 fill-current text-primary-icon sm:hidden" />
                <span className="text-trim max-sm:sr-only">生成を止める</span>
              </span>
            </span>
          </Button>
        </div>
      </div>
      {below}
    </form>
  );
}
