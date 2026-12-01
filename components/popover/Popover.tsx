"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type ToggleEvent } from "react";
import { ChevronDownIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { placeBelowAnchor } from "../../lib/anchor.js";

export interface PopoverProps {
  /** 開くボタンの名前。ポップオーバーの名前（aria-labelledby）にもなる */
  label: string;
  /** 補足の内容や、絞り込みの条件のような小さなフォーム */
  children: ReactNode;
  /** 開くボタンの外側の配置（余白と幅）だけに使う */
  className?: string;
}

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
export function Popover({ label, children, className }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const buttonId = useId();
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

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // 変換中の Esc キーは変換の取り消しに使う。中のメニューが先に Esc キーを受けたときも閉じない
    if (e.key !== "Escape" || e.nativeEvent.isComposing || e.defaultPrevented) return;
    e.preventDefault();
    popoverRef.current?.hidePopover();
  }

  return (
    <>
      <Button
        id={buttonId}
        aria-expanded={open}
        aria-controls={popoverId}
        popoverTarget={popoverId}
        className={className}
      >
        {/* 文字を Button の text-trim で包ませるため、Fragment で包まずに並べる */}
        {label}
        <ChevronDownIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        role="dialog"
        aria-labelledby={buttonId}
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        // 手前の層に出るので z- は付けない。置き方は Menu と同じ：anchor positioning では、ボタンの真下・左端そろえに置き、
        // 下に入らなければ上に出す。popover の既定の inset と margin を外して、置き場所の既定の揃えを使う
        className="inset-auto mx-0 my-1 w-80 max-w-[calc(100vw-2rem)] rounded-lg border bg-popover p-4 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block]"
      >
        {children}
      </div>
    </>
  );
}
