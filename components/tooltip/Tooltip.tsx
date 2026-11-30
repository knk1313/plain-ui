"use client";

import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
  type ReactElement,
  type ToggleEvent,
} from "react";

export interface TooltipProps {
  /** ツールチップに出す短い文字。押せるものや大事な情報は入れない（タッチの画面では見えない） */
  content: string;
  /** 対象の要素を1つ。Button のように、受け取った props を DOM の要素へそのまま渡す部品にする */
  children: ReactElement<TooltipTriggerProps>;
}

// 対象の要素に足す props。使う側が同じ props を渡していれば、両方を呼ぶ
interface TooltipTriggerProps {
  "aria-describedby"?: string;
  style?: CSSProperties;
  onPointerEnter?: (e: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (e: PointerEvent<HTMLElement>) => void;
  onFocus?: (e: FocusEvent<HTMLElement>) => void;
  onBlur?: (e: FocusEvent<HTMLElement>) => void;
}

// マウスを乗せてから出るまでと、離してから消えるまでの待ち時間（#59 で決めた値）
const SHOW_DELAY = 500;
const HIDE_DELAY = 100;
// 対象とツールチップの間の隙間（anchor positioning の my-1 と同じ4px）
const GAP = 4;
// 画面の端から離す幅（代わりの計算で、画面の外へはみ出さないようにする）
const EDGE = 8;

// anchor positioning に対応しているか。対応していなければ、出すときに対象の位置から計算して置く（Menu と同じ判定）
function supportsAnchorPositioning(): boolean {
  return typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("position-area", "block-end");
}

// キーボードで移ったフォーカスか。マウスで押したときのフォーカスでは、すぐには出さない
function isFocusVisible(el: HTMLElement): boolean {
  try {
    return el.matches(":focus-visible");
  } catch {
    return true;
  }
}

// マウスを乗せたとき（0.5秒後）と、キーボードでフォーカスしたとき（すぐ）に、対象の名前や短い補足を出す。
// popover="manual" で最前面の層に出し、Esc キーで消す。ツールチップの上へマウスを移しても消さない（WCAG 1.4.13）
export function Tooltip({ content, children }: TooltipProps) {
  const id = useId();
  // anchor-name に使える形にする（useId の値には、名前に使えない文字が入る）
  const anchorName = `--tooltip-${id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const tipRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // マウスが対象かツールチップの上にあるか、キーボードのフォーカスがあるか。どちらかがあれば消さない
  const hovering = useRef(false);
  const focused = useRef(false);
  const [open, setOpen] = useState(false);
  // 出ているか。toggle イベントは後から届くので、先に届く beforetoggle で書き換え、二重に出さないようにする
  const shown = useRef(false);

  function clearTimer() {
    clearTimeout(timer.current);
    timer.current = undefined;
  }

  function show() {
    clearTimer();
    const tip = tipRef.current;
    if (!tip || shown.current) return;
    tip.showPopover();
    if (!supportsAnchorPositioning()) place(tip);
  }

  function hide() {
    clearTimer();
    const tip = tipRef.current;
    if (tip && shown.current) tip.hidePopover();
  }

  // 代わりの計算：対象の真下に、対象の中央に合わせて置く。下に入らなければ上に出し、左右は画面の中に収める
  function place(tip: HTMLElement) {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    // my-1 の余白は anchor positioning のためのもの。ここで足すと GAP と二重になる（上に出すときは対象に重なる）ので、外す
    tip.style.margin = "0";
    const size = tip.getBoundingClientRect();
    const view = tip.ownerDocument.defaultView;
    const width = view?.innerWidth ?? Infinity;
    const height = view?.innerHeight ?? Infinity;
    const left = Math.min(Math.max(rect.left + rect.width / 2 - size.width / 2, EDGE), width - size.width - EDGE);
    const below = rect.bottom + GAP;
    const top = below + size.height > height ? rect.top - GAP - size.height : below;
    tip.style.left = `${Math.max(left, EDGE)}px`;
    tip.style.top = `${top}px`;
  }

  function handlePointerEnter(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    hovering.current = true;
    clearTimer();
    if (!shown.current) timer.current = setTimeout(show, SHOW_DELAY);
  }

  function handlePointerLeave(e: PointerEvent<HTMLElement>) {
    if (e.pointerType === "touch") return;
    hovering.current = false;
    clearTimer();
    if (!focused.current) timer.current = setTimeout(hide, HIDE_DELAY);
  }

  function handleFocus(e: FocusEvent<HTMLElement>) {
    if (!isFocusVisible(e.currentTarget)) return;
    focused.current = true;
    show();
  }

  function handleBlur() {
    focused.current = false;
    if (!hovering.current) hide();
  }

  // 消えている間に外されたときに、待ち時間の後で出さないようにする
  useEffect(() => clearTimer, []);

  // 出ている間は、フォーカスがどこにあっても Esc キーで消せるようにする。
  // ダイアログの中で出したときは、1回目の Esc キーでツールチップだけを消し、ダイアログは閉じない
  useEffect(() => {
    if (!open) return;
    const doc = tipRef.current?.ownerDocument;
    if (!doc) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      hide();
    }
    doc.addEventListener("keydown", handleKeyDown, true);
    return () => doc.removeEventListener("keydown", handleKeyDown, true);
  }, [open]);

  function handleBeforeToggle(e: ToggleEvent<HTMLSpanElement>) {
    shown.current = e.newState === "open";
  }

  function handleToggle(e: ToggleEvent<HTMLSpanElement>) {
    setOpen(e.newState === "open");
  }

  // 使う側が渡した props と、ツールチップの props の両方を呼ぶ
  const own = children.props;
  const trigger = cloneElement(children, {
    "aria-describedby": [own["aria-describedby"], id].filter(Boolean).join(" "),
    // anchor positioning で、ツールチップを対象に結ぶ
    style: { ...own.style, anchorName } as CSSProperties,
    onPointerEnter: e => {
      triggerRef.current = e.currentTarget;
      own.onPointerEnter?.(e);
      handlePointerEnter(e);
    },
    onPointerLeave: e => {
      own.onPointerLeave?.(e);
      handlePointerLeave(e);
    },
    onFocus: e => {
      triggerRef.current = e.currentTarget;
      own.onFocus?.(e);
      handleFocus(e);
    },
    onBlur: e => {
      own.onBlur?.(e);
      handleBlur();
    },
  });

  return (
    <>
      {trigger}
      <span
        ref={tipRef}
        id={id}
        popover="manual"
        role="tooltip"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        style={{ positionAnchor: anchorName } as CSSProperties}
        // 手前の層に出るので z- は付けない。anchor positioning では、対象の真下・中央に置き、
        // 下に入らなければ上に出す。popover の既定の inset と margin を外して、置き場所の既定の揃えを使う
        className="inset-auto mx-0 my-1 max-w-xs rounded-sm border bg-popover px-2 py-1 text-sm text-popover-foreground shadow-md [position-area:block-end] [position-try-fallbacks:flip-block]"
      >
        {content}
      </span>
    </>
  );
}
