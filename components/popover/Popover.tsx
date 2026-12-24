"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type ToggleEvent } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Tooltip } from "../tooltip/Tooltip.js";
import { placeBelowAnchor } from "../../lib/anchor.js";
import { cn } from "../../lib/cn.js";
import { isImeKey } from "../../lib/ime.js";

export type PopoverSize = "md" | "lg";

export interface PopoverProps {
  /** 開くボタンの名前。ポップオーバーの名前（aria-labelledby）にもなる */
  label: string;
  /**
   * 補足の内容や、絞り込みの条件のような小さなフォーム。
   * 中の操作でポップオーバーを閉じるときは、閉じる関数を受け取る関数で渡す（例：通知を開いたら閉じる）
   */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** 開くボタンの名前の後ろに添える、未読の件数のような短い表示。ポップオーバーの名前には含めない */
  badge?: ReactNode;
  /**
   * 渡すと、開くボタンをアイコンだけのボタン（ghost、size="icon"）にする。label は見えない文字で読み上げの名前にし、ツールチップでも見せる。
   * badge はアイコンの右上に重ねて出す。通知のような、どの画面にもあり、アイコンで伝わる開くボタンだけに使う
   */
  icon?: ReactNode;
  /** 幅。省いたときは md（320px）。lg は通知の一覧のような広い中身に使い、384px にし、768px 未満では画面の幅いっぱいに広げる */
  size?: PopoverSize;
  /** 開くボタンの外側の配置（余白と幅）だけに使う */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く。
// lg の768px未満は、anchor positioning では開いたボタンの下の行の全幅（block-end span-all）に引き伸ばす。
// 対応しないブラウザでは、placeBelowAnchor が書く left を !important の left-0 と right-0 で上書きし、画面の幅に広げる
const sizes: Record<PopoverSize, string> = {
  md: "w-80 max-w-[calc(100vw-2rem)]",
  lg: "w-96 max-w-[calc(100vw-2rem)] max-md:w-auto max-md:max-w-none max-md:left-0! max-md:right-0! max-md:justify-self-stretch max-md:[position-area:block-end_span-all]",
};

// 開いたときにフォーカスを移す先。中の最初の入力欄を選び、なければ最初のフォーカスできる要素を選ぶ
const INPUT_SELECTOR = 'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)';
const FOCUSABLE_SELECTOR = 'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])';

// 中の最初の入力欄。ラジオボタンなら、同じグループの選んでいるものにする（Tab キーで入ったときと同じ止まり先にする）
function firstInput(popover: HTMLElement): HTMLElement | null {
  const input = popover.querySelector<HTMLInputElement>(INPUT_SELECTOR);
  if (!input || input.type !== "radio" || !input.name) return input;
  const radios = Array.from(popover.querySelectorAll<HTMLInputElement>('input[type="radio"]:not(:disabled)'));
  return radios.find(radio => radio.name === input.name && radio.checked) ?? input;
}

// Popover API（popovertarget）で開閉し、フォーカスの移し方と戻し方を自作する（docs/components/popover.md の「ポップオーバーの作り方」）。
// 外を押したときと Esc キーで閉じる。Tab キーで外へ出ても閉じない（入力の途中で内容を失わないため）
export function Popover({ label, children, badge, icon, size = "md", className }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const buttonId = useId();
  const labelId = useId();
  const nameId = useId();
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);

  // 開くボタンは Button の部品なので ref を受け取れない。id でたどる
  function trigger(): HTMLElement | null {
    return popoverRef.current?.ownerDocument.getElementById(buttonId) ?? null;
  }

  // React は toggle と beforetoggle を親へ伝える。中に置いたメニューの開閉では何もしない
  function handleBeforeToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    const popover = e.currentTarget;
    if (e.newState === "open") {
      // anchor positioning に対応しないブラウザでだけ、ボタンの位置から計算して置く（lib/anchor.ts）
      placeBelowAnchor(popover, trigger());
      return;
    }
    // 閉じる直前に、フォーカスが中にあるか、どこにもない（外の何もない所を押した）ときだけ、開いたボタンへ戻す。
    // 外の別の入力欄やボタンを押して閉じたとき、Tab キーで外へ出た後に閉じたときは、移った先に残す
    const active = popover.ownerDocument.activeElement;
    if (!active || active === popover.ownerDocument.body || popover.contains(active)) trigger()?.focus();
  }

  function handleToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    const isOpen = e.newState === "open";
    setOpen(isOpen);
    if (!isOpen) return;
    const popover = e.currentTarget;
    const target = firstInput(popover) ?? popover.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    // フォーカスできる要素がなければ、開いたボタンに残す。中身は DOM の並びでボタンの直後にあるので、読み上げで続けて読める
    target?.focus();
  }

  function close() {
    popoverRef.current?.hidePopover();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // 変換中の Esc キーは変換の取り消しに使う。中のメニューが先に Esc キーを受けたときも閉じない
    if (e.key !== "Escape" || isImeKey(e.nativeEvent) || e.defaultPrevented) return;
    e.preventDefault();
    popoverRef.current?.hidePopover();
  }

  const openButton = icon ? (
    // アイコンだけのボタン。読み上げの名前は、見えない label と badge の読み上げ用の文字（「通知、未読3件」）にする。
    // 見る人には、同じ label をツールチップで出す（docs/components/tooltip.md）
    <Tooltip content={label}>
      <Button
        id={buttonId}
        variant="ghost"
        size="icon"
        aria-labelledby={nameId}
        aria-expanded={open}
        aria-controls={popoverId}
        popoverTarget={popoverId}
        className={cn("relative", className)}
      >
        {icon}
        <span id={nameId}>
          <span id={labelId} className="sr-only">
            {label}
          </span>
          {/* 件数は、アイコンの中央から右へ伸ばし、アイコンの右上に重ねる。桁が増えてもアイコンを隠さない。ボタンの押せる範囲は size-11 のまま変えない */}
          {badge && <span className="pointer-events-none absolute left-1/2 -top-1 flex">{badge}</span>}
        </span>
      </Button>
    </Tooltip>
  ) : (
    <Button id={buttonId} aria-expanded={open} aria-controls={popoverId} popoverTarget={popoverId} className={className}>
      {/* ポップオーバーの名前を label の文字だけにするため、id を付けて包む。Button が文字を包むときと同じ text-trim を付ける */}
      <span id={labelId} className="text-trim">
        {label}
      </span>
      {badge}
      <ChevronDownIcon aria-hidden="true" className="size-4 text-icon" />
    </Button>
  );

  return (
    <>
      {openButton}
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        role="dialog"
        aria-labelledby={labelId}
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        // 手前の層に出るので z- は付けない。置き方は Menu と同じ：anchor positioning では、ボタンの真下・左端そろえに置き、
        // 下に入らなければ上に出す。popover の既定の inset と margin を外して、置き場所の既定の揃えを使う
        className={cn(
          "inset-auto mx-0 my-1 rounded-lg border bg-popover p-4 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block]",
          sizes[size],
        )}
      >
        {typeof children === "function" ? children(close) : children}
      </div>
    </>
  );
}
