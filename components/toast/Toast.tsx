"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Button } from "../button/Button.js";
import { CloseButton } from "../close-button/CloseButton.js";

export interface ToastAction {
  /** 操作のボタンの文言（「元に戻す」など） */
  label: string;
  /** 押したときに呼ばれる。呼んだ後、トーストを閉じる */
  onClick: () => void;
}

export interface ToastOptions {
  /** 「元に戻す」のような操作。渡すと、消えるまでの時間を10秒にする */
  action?: ToastAction;
}

/** トーストを出す関数。message は「保存しました。」のような、操作の完了を伝える短い文 */
export type ShowToast = (message: string, options?: ToastOptions) => void;

export interface ToastProviderProps {
  /** トーストを出す画面。この中の部品から useToast() で出せる */
  children: ReactNode;
}

interface ToastEntry {
  id: number;
  message: string;
  action?: ToastAction;
  /** トーストを出したときにフォーカスがあった要素。main のないページで、閉じた後に戻す先にする */
  opener: HTMLElement | null;
}

// 並べる上限。超えたら古いものから消す
const MAX_TOASTS = 3;
// 消えるまでの時間（ミリ秒）。操作を含むトーストは、押すまでの時間を残すため長くする
const DURATION = 5000;
const DURATION_WITH_ACTION = 10000;

const ToastContext = createContext<ShowToast | null>(null);

// モーダルのダイアログを開いているか。:modal に対応しないブラウザでは、開いているダイアログをモーダルとみなす
function modalDialogOpen(doc: Document): boolean {
  return Array.from(doc.querySelectorAll("dialog[open]")).some(dialog => {
    try {
      return dialog.matches(":modal");
    } catch {
      return true;
    }
  });
}

// 戻す先の要素にフォーカスを移す。移せたら true。ページから消えた要素や、押せなくなった要素には移せない
function focusIfPossible(element: HTMLElement | null): boolean {
  if (!element || !element.isConnected) return false;
  element.focus();
  return element.ownerDocument.activeElement === element;
}

// 戻す先がないときの移し先。body に落とすと、キーボードと読み上げの位置がページの先頭に飛ぶので、
// 使う側の本文（main）へ移す。main がフォーカスできなければ、Tabキーの順に入らない tabindex="-1" を
// 移している間だけ付け、外れたら取り除く。main がページになければ false を返す
function focusMain(doc: Document): boolean {
  const main = doc.querySelector<HTMLElement>("main, [role='main']");
  if (!main) return false;
  if (!main.hasAttribute("tabindex")) {
    main.setAttribute("tabindex", "-1");
    main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
  }
  // 見ていた位置が動かないように、スクロールせずに移す
  main.focus({ preventScroll: true });
  return true;
}

// トーストを出す仕組み。画面の右下（768px未満では下の中央）の、最前面の層（popover="manual"）に並べる
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  // モーダルのダイアログを開いている間の、操作のあるトーストを、出すたびではなく1回だけ知らせる
  const warned = useRef(false);
  // フォーカスが乗っているトーストの id と、トーストに移る前にフォーカスがあった要素。
  // 閉じたトーストからフォーカスを移す先を決めるのに使う
  const focusedId = useRef<number | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  // マウスが乗っているトーストの id。そのトーストが消えたことを知るのに使う
  const hoveredId = useRef<number | null>(null);
  // 前の描画での並び。閉じたトーストが並びのどこにあったかを知るのに使う
  const previousToasts = useRef<ToastEntry[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const show = useCallback<ShowToast>((message, options) => {
    const region = regionRef.current;
    if (options?.action && region && modalDialogOpen(region.ownerDocument) && !warned.current) {
      warned.current = true;
      console.warn("Toast: モーダルのダイアログを開いている間は、操作のあるトーストを出さない。操作の要る知らせはダイアログの中に出す");
    }
    const id = nextId.current++;
    // 出したときにフォーカスがあった要素を覚える。トーストの中や body は、戻す先にならないので覚えない
    const active = region?.ownerDocument.activeElement;
    const opener = active instanceof HTMLElement && active !== active.ownerDocument.body && !region?.contains(active) ? active : null;
    // 新しい順に並べ、上限を超えた古いものを消す
    setToasts(prev => [{ id, message, action: options?.action, opener }, ...prev].slice(0, MAX_TOASTS));
  }, []);

  // 読み上げの領域は、トーストを足す前から置いておく必要があるので、出ている間ずっと最前面の層に出しておく。
  // 中が空のときも領域は残るが、押す操作を通す（pointer-events-none）ので、後ろの画面の操作を妨げない
  useEffect(() => {
    const region = regionRef.current;
    if (!region || typeof region.showPopover !== "function") return;
    region.showPopover();
    // 最前面の層では後から出したものが手前に重なる。ダイアログを開いたら、トーストを手前に出し直す
    const observer = new MutationObserver(records => {
      const dialogOpened = records.some(
        record => record.target instanceof HTMLDialogElement && record.target.hasAttribute("open"),
      );
      if (!dialogOpened || !region.matches(":popover-open")) return;
      region.hidePopover();
      region.showPopover();
    });
    observer.observe(region.ownerDocument.documentElement, { attributes: true, attributeFilter: ["open"], subtree: true });
    return () => {
      observer.disconnect();
      if (region.matches(":popover-open")) region.hidePopover();
    };
  }, []);

  // フォーカスが乗っていたトーストが消えたら（閉じるボタン、操作のボタン、時間切れ、上限を超えたとき）、
  // 次のトーストの閉じるボタンへ、なければトーストに移る前の要素へ、フォーカスを移す。
  // その要素がもうなければ main へ、main もなければトーストを出したときの要素へ、それもなければ body に残す。
  // 操作の onClick がフォーカスをほかへ移したときは、移した先を優先して何もしない
  useLayoutEffect(() => {
    const previous = previousToasts.current;
    previousToasts.current = toasts;
    const region = regionRef.current;
    const id = focusedId.current;
    if (!region || id === null || toasts.some(toast => toast.id === id)) return;
    focusedId.current = null;
    const doc = region.ownerDocument;
    if (doc.activeElement && doc.activeElement !== doc.body) return;
    // 次のトーストは、閉じたものの1つ下（古いほう）。一番下だったときは、1つ上
    const index = previous.findIndex(toast => toast.id === id);
    const remaining = new Set(toasts.map(toast => toast.id));
    const after = previous.slice(index + 1).find(toast => remaining.has(toast.id));
    const before = previous.slice(0, Math.max(index, 0)).reverse().find(toast => remaining.has(toast.id));
    const next = after ?? before;
    const close = next && region.querySelector<HTMLElement>(`[data-toast-id="${next.id}"] [data-toast-close]`);
    if (close) {
      close.focus();
      return;
    }
    // トーストに移る前の要素、使う側の main、トーストを出したときの要素の順に試す。
    // どれもなければ、フォーカスは body に残る（main のないページで、ほかに移せる先がないため）
    const closed = previous[index];
    if (!focusIfPossible(returnFocus.current) && !focusMain(doc)) focusIfPossible(closed?.opener ?? null);
    returnFocus.current = null;
  }, [toasts]);

  // 閉じたトーストの中にフォーカスがあったときは、blur が届かないことがあるので、並びが変わるたびに確かめ直す
  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    setFocused(region.contains(region.ownerDocument.activeElement));
  }, [toasts]);

  // マウスが乗っていたトーストが消えると、ブラウザは pointerout を出さず、onPointerLeave が呼ばれない。
  // 止めたままにすると、残りのトーストも後から出したトーストも消えなくなるので、ここで再開する。
  // マウスの下に次のトーストが来たときは、pointerover が届いて、また止まる
  useEffect(() => {
    if (hoveredId.current === null || toasts.some(toast => toast.id === hoveredId.current)) return;
    hoveredId.current = null;
    setHovering(false);
  }, [toasts]);

  // onPointerEnter は使わない。消えたトーストの下から次のトーストが現れたとき、React が呼ばないことがある
  function handlePointerOver(e: PointerEvent<HTMLDivElement>) {
    const item = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-toast-id]") : null;
    if (!item) return;
    hoveredId.current = Number(item.dataset.toastId);
    setHovering(true);
  }

  function handlePointerLeave() {
    hoveredId.current = null;
    setHovering(false);
  }

  function handleFocus(e: FocusEvent<HTMLDivElement>) {
    setFocused(true);
    // 外から入ってきたときだけ、戻す先を覚える
    if (!e.currentTarget.contains(e.relatedTarget) && e.relatedTarget instanceof HTMLElement) {
      returnFocus.current = e.relatedTarget;
    }
    const item = e.target.closest<HTMLElement>("[data-toast-id]");
    focusedId.current = item ? Number(item.dataset.toastId) : null;
  }

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setFocused(false);
    // ほかの要素へ移ったときだけ、乗っていたトーストを忘れる。
    // 移る先がない（relatedTarget が null）のは、ウィンドウを離れたときか、トーストが消えたときなので覚えておく
    if (e.relatedTarget) focusedId.current = null;
  }

  // マウスやフォーカスがどれかに乗っている間は、すべてのトーストの時間を止める。
  // 1つだけ止めると、ほかのトーストが消えて、乗せているトーストの位置が動く
  const paused = hovering || focused;

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        ref={regionRef}
        popover="manual"
        role="status"
        onPointerOver={handlePointerOver}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        // 最前面の層に出るので z- は付けない。popover の既定の枠、余白、地の色を外す。
        // 768px未満は下の中央、768px以上は右下に置き、ホームバーに重ならないようにセーフエリアの分を空ける。
        // トーストの間の隙間は、後ろのページを押せるように、押せる範囲から外す
        className="pointer-events-none top-auto inset-x-0 bottom-0 mx-auto my-0 w-full max-w-sm overflow-visible border-0 bg-transparent p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:left-auto md:mx-0 md:pr-[max(1rem,env(safe-area-inset-right))]"
      >
        <div className="flex flex-col gap-2">
          {toasts.map(toast => (
            <ToastItem key={toast.id} toast={toast} paused={paused} onDismiss={dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

interface ToastItemProps {
  toast: ToastEntry;
  paused: boolean;
  onDismiss: (id: number) => void;
}

// 1件のトースト。止めている間は残りの時間を覚えておき、再開したら残りの時間で消す
function ToastItem({ toast, paused, onDismiss }: ToastItemProps) {
  const { id, message, action } = toast;
  const remaining = useRef(action ? DURATION_WITH_ACTION : DURATION);

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => onDismiss(id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt;
    };
  }, [paused, id, onDismiss]);

  return (
    // 出るときだけ、不透明度を150msで変える。動きを減らす設定では動かさない
    // 文が折り返しても、ボタン（44px）を文の1行目に揃える。文の上下に (44px - 1行) / 2 の余白を足し、1行目の中央をボタンの中央に合わせる（docs/layout/alignment.md の並びの揃え）
    <div
      data-toast-id={id}
      className="pointer-events-auto flex items-start gap-2 rounded-lg border bg-popover py-2 pl-4 pr-2 text-popover-foreground shadow-md transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none"
    >
      {/* lint-ignore SPACING-001 余白の量ではなく、文の1行目の中央を44pxのボタンの中央に合わせる計算（docs/layout/alignment.md の並びの揃え。docs/spacing/scale.md の例外） */}
      <p className="flex-1 py-[calc((2.75rem-1lh)/2)] text-sm">{message}</p>
      {action && (
        <Button
          onClick={() => {
            action.onClick();
            onDismiss(id);
          }}
        >
          {action.label}
        </Button>
      )}
      <CloseButton data-toast-close="" onClick={() => onDismiss(id)} />
    </div>
  );
}

// トーストを出す関数を返す。ToastProvider の中で使う
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast: ToastProvider の中で使う");
  return show;
}
