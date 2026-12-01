import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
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
  /**
   * 送信するときに、入力中の文章で呼ぶ。空白だけのときと、生成中は呼ばない。入力欄を空にするのは使う側で行う。
   * 一度呼んだら、使う側が value か generating を変えるまで、続けて押しても呼ばない（二重に送らない）。
   * 送らなかったとき（添付のアップロード中など）は、その場で false を返す。続けて送れるように戻す（Promise で返した値は見ない）
   */
  onSubmit: (value: string) => void | boolean | Promise<void>;
  /** 送信した後の返答を生成している間は true。送信のボタンを「生成を止める」のボタンに替え、Enter でも送らない */
  generating?: boolean;
  /** 「生成を止める」のボタンを押したときに呼ぶ。generating を渡すときは必ず渡す */
  onStop?: () => void;
  /** 入力欄の上に置く内容（添付したファイルのチップなど） */
  above?: ReactNode;
  /** 入力欄の横、送信のボタンの前に置く内容（添付するボタン、パネルを開くボタンなど）。狭い画面では、送信のボタンの上に縦に並ぶ。アイコンだけの44pxのボタンを置く */
  beside?: ReactNode;
  /**
   * 入力欄のすぐ上に置く、送信の操作全体への知らせ（送信できない理由など）。添付ごとの状態は above の中に置く。
   * above とは16px離し、入力欄の側に寄せて、別の塊にする（COMPONENTS-081）。
   * 入力欄の下には置かない。出たときに、入力欄とボタンが押し上げられて動く（COMPONENTS-084）
   */
  notice?: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// field-sizing に対応しないブラウザで、行の数に合わせて伸ばすときの最小と最大の行数。
// 最大の8行は、Textarea の最大の高さ（max-h-60、240px）に収まる行数（26px × 8 + 上下の余白と枠線）
const MIN_ROWS = 3;
const MAX_ROWS = 8;

// 送信のボタンを文字で示す、広い画面の幅（768px以上。Sidebar のドロワーの境界と同じ）
const WIDE_QUERY = "(min-width: 48rem)";
// 指で操作する画面（タッチの画面）。Enter キーで改行し、送信はボタンだけで行う
const COARSE_QUERY = "(pointer: coarse)";

// 画面の条件に合うかを返し、変わったら描き直す。matchMedia のない環境（テストなど）とサーバーでは、fallback を返す
function useMediaQuery(query: string, fallback: boolean): boolean {
  return useSyncExternalStore(
    onChange => {
      if (typeof matchMedia !== "function") return () => {};
      const list = matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => (typeof matchMedia === "function" ? matchMedia(query).matches : fallback),
    () => fallback,
  );
}

// AI やチャットに送る文章の入力欄。Enter で送信し、Shift+Enter で改行する。タッチの画面では、Enter で改行し、ボタンだけで送信する。
// 文章は使う側で持ち（value と onChange）、送信と生成を止める処理も使う側で行う。
// ref は入力欄（textarea）に渡す。ComposerPanel の anchor や ComposerAttachments の emptyFocusRef に、同じ ref を渡せる
export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(function Composer(
  { value, onChange, onSubmit, generating = false, onStop, above, beside, notice, className, disabled, onKeyDown, ...props },
  ref,
) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // 使う側の ref にも、同じ入力欄を渡す。描いた直後（effect より前）に入るので、使う側の effect から使える
  useImperativeHandle(ref, () => inputRef.current!, []);
  const wide = useMediaQuery(WIDE_QUERY, true);
  const coarse = useMediaQuery(COARSE_QUERY, false);

  // 送った後、使う側が value か generating を変えるまでは、もう一度送らない。
  // 使う側が送信を非同期で始め、描き直す前にもう一度押されても、二重に送らないようにする
  const sentRef = useRef(false);
  useEffect(() => {
    sentRef.current = false;
  }, [value, generating]);

  // 入力欄は見える名前を置かないことが多い。名前のないまま描いたときに、1回だけ知らせる（SearchField と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("Composer: aria-label か aria-labelledby で入力欄に名前を付ける");
  }, [unlabeled]);

  // 送信のボタンと Enter キーの両方から呼ぶ。空白だけのとき、生成中、押せないとき、送った直後は送らない
  const send = () => {
    if (disabled || generating || sentRef.current) return;
    if (value.trim() === "") {
      // 押せるままにして、押したときは入力する場所へフォーカスを移す（docs/interaction/states.md の押せない状態）
      inputRef.current?.focus();
      return;
    }
    // 同期して false を返したときは、送らなかったことにする。Promise を返したときは、失敗しても、
    // 使う側が value も generating も変えないことがあるので、終わったら（失敗も含めて）送り直せるようにする
    let result: ReturnType<typeof onSubmit>;
    try {
      result = onSubmit(value);
    } catch (error) {
      sentRef.current = false;
      throw error;
    }
    sentRef.current = result !== false;
    if (result instanceof Promise) {
      const release = () => {
        sentRef.current = false;
      };
      result.then(release, release);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // ページを読み込み直さないように、フォームの送信を止めてから送る
    event.preventDefault();
    send();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    // タッチの画面では、Enter は改行に使う。画面のキーボードには Shift+Enter がないため、送信はボタンだけで行う
    if (coarse) return;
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
    // 添付の一覧（above）と、知らせと入力欄の組は、16px離して別の塊にする
    <form className={cn("flex flex-col gap-4", className)} onSubmit={handleSubmit}>
      {above}
      {/* 知らせの側で、入力欄との間（mb-2）を空ける。知らせがないときに、空の読み上げの領域で間が空かないようにする */}
      <div>
        {notice}
        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            rows={rows}
            // 画面のキーボードの Enter キーの表示を、押したときの働きに合わせる（タッチの画面では改行）
            enterKeyHint={coarse ? "enter" : "send"}
            value={value}
            disabled={disabled}
            onChange={event => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1"
            {...props}
          />
          {/* 狭い画面（768px未満）では、入力欄の右に、添付などのボタンの下へ送信のボタンを縦に並べる。
              どのボタンも、Button の size="icon"（44px四方）のアイコンだけにそろえる。広い画面では、横に並べて送信は文字で示す */}
          <div className="flex shrink-0 flex-col items-center justify-end gap-2 md:flex-row">
            {beside}
            {/* 送信と生成を止めるは、同じボタンの文言と働きを替える。押したボタンからフォーカスを外さないためである。
                幅が変わっても同じ要素のまま、size と中身だけを替える */}
            {wide ? (
              <Button type={generating ? "button" : "submit"} variant="primary" disabled={disabled} onClick={generating ? onStop : undefined}>
                {/* 文言が替わっても幅を変えないように、2つの文言を重ね、使わないほうを見えなくする（INTERACTION-014 と同じ形） */}
                <span className="grid justify-items-center">
                  <span className={cn("col-start-1 row-start-1 text-trim", generating && "invisible")} aria-hidden={generating || undefined}>
                    送信する
                  </span>
                  <span className={cn("col-start-1 row-start-1 text-trim", !generating && "invisible")} aria-hidden={!generating || undefined}>
                    生成を止める
                  </span>
                </span>
              </Button>
            ) : (
              <Button
                type={generating ? "button" : "submit"}
                variant="primary"
                size="icon"
                aria-label={generating ? "生成を止める" : "送信する"}
                disabled={disabled}
                onClick={generating ? onStop : undefined}
              >
                {generating ? (
                  <SquareIcon aria-hidden="true" className="size-4 fill-current text-primary-icon" />
                ) : (
                  <ArrowUpIcon aria-hidden="true" className="size-4 text-primary-icon" />
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
});
