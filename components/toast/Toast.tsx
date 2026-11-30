"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react";
import { XIcon } from "lucide-react";
import { Button } from "../button/Button.js";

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

// トーストを出す仕組み。画面の右下（768px未満では下の中央）の、最前面の層（popover="manual"）に並べる
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  // モーダルのダイアログを開いている間の、操作のあるトーストを、出すたびではなく1回だけ知らせる
  const warned = useRef(false);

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
    // 新しい順に並べ、上限を超えた古いものを消す
    setToasts(prev => [{ id, message, action: options?.action }, ...prev].slice(0, MAX_TOASTS));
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

  // 閉じたトーストの中にフォーカスがあったときは、blur が届かないことがあるので、並びが変わるたびに確かめ直す
  useEffect(() => {
    const region = regionRef.current;
    if (!region) return;
    setFocused(region.contains(region.ownerDocument.activeElement));
  }, [toasts]);

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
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
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        onFocus={() => setFocused(true)}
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
    // 文が折り返しても、ボタン（44px）を文の1行目に揃える。文の上下に (44px - 1行) / 2 の余白を足し、1行目の中央をボタンの中央に合わせる（docs/layout.md の並びの揃え）
    <div className="pointer-events-auto flex items-start gap-2 rounded-lg border bg-popover py-2 pl-4 pr-2 text-popover-foreground shadow-md transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none">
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
      <Button variant="ghost" size="icon" aria-label="閉じる" onClick={() => onDismiss(id)}>
        <XIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
    </div>
  );
}

// トーストを出す関数を返す。ToastProvider の中で使う
export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast: ToastProvider の中で使う");
  return show;
}
