import { useEffect, useRef, useSyncExternalStore, type KeyboardEvent, type RefObject } from "react";

// Composer と PromptBox が共有する、送信の入力の約束事。部品の内部で使うので、components/index.ts からは書き出さない
// （Button の buttonStyle と同じ）

// 指で操作する画面（タッチの画面）。Enter キーで改行し、送信はボタンだけで行う
export const COARSE_QUERY = "(pointer: coarse)";

// field-sizing に対応しないブラウザで、行の数に合わせて伸ばすときの最小と最大の行数。
// 最大の8行は、入力欄の最大の高さ（max-h-60、240px）に収まる行数（26px × 8 + 上下の余白と枠線）
const MIN_ROWS = 3;
const MAX_ROWS = 8;

/** 改行の数から、入力欄の行数を決める。既定は3〜8行 */
export function textareaRows(value: string, min = MIN_ROWS, max = MAX_ROWS): number {
  return Math.min(Math.max(value.split("\n").length, min), max);
}

/** 画面の条件に合うかを返し、変わったら描き直す。matchMedia のない環境（テストなど）とサーバーでは、fallback を返す */
export function useMediaQuery(query: string, fallback: boolean): boolean {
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

/** 入力欄は見える名前を置かないことが多い。名前のないまま描いたときに、1回だけ知らせる */
export function useWarnUnlabeled(name: string, props: { "aria-label"?: string; "aria-labelledby"?: string; id?: string }) {
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn(`${name}: aria-label か aria-labelledby で入力欄に名前を付ける`);
  }, [unlabeled, name]);
}

interface UseComposerSendOptions {
  value: string;
  generating: boolean;
  disabled?: boolean;
  onSubmit: (value: string) => void | boolean | Promise<void>;
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

/**
 * 送信のボタンと Enter キーの両方から呼ぶ send と、入力欄の onKeyDown に使う関数を返す。
 * 空白だけのとき、生成中、押せないとき、送った直後は送らない。
 * 送った後、使う側が value か generating を変えるまでは、もう一度送らない（描き直す前の二重の送信を防ぐ）
 */
export function useComposerSend({ value, generating, disabled, onSubmit, inputRef }: UseComposerSendOptions) {
  const coarse = useMediaQuery(COARSE_QUERY, false);

  const sentRef = useRef(false);
  useEffect(() => {
    sentRef.current = false;
  }, [value, generating]);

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

  /** 使う側の onKeyDown を先に呼び、止められなかったときだけ、Enter で送る */
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>, onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void) => {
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

  return { send, handleKeyDown, coarse };
}
