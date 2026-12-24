"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";
import { placeAboveAnchor, supportsAnchorPositioning } from "../../lib/anchor.js";
import { isImeKey } from "../../lib/ime.js";

export interface ComposerPanelOption {
  /** 選んだときに onSelect で受け取る値。コマンドの名前など */
  value: string;
  /** 一覧に出す名前 */
  label: string;
  /** 名前の下に出す補足。コマンドで何をするかなど */
  description?: string;
}

export interface ComposerPanelProps {
  /** パネルを結ぶ入力欄（コンポーザーの textarea）。パネルはこの入力欄の真上に、同じ幅で開く */
  anchor: RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  /** 開いているか。開く時機（「/」を入力したときなど）は、使う側が入力欄の文字から決める */
  open: boolean;
  /** 候補の一覧の名前。読み上げで、何の候補かを伝える（「コマンド」など） */
  label: string;
  /** 候補。使う側が、入力した語で絞ってから渡す。並べた順に出す */
  options: ComposerPanelOption[];
  /** 候補を選んだとき（Enter キーか、押したとき）に呼ぶ。入力欄の文字の書き換えと、パネルを閉じるのは使う側で行う */
  onSelect: (option: ComposerPanelOption) => void;
  /** Esc キーを押したときと、入力欄から離れたときに呼ぶ。open を false にする */
  onClose: () => void;
  /** 候補が0件のときに出す文。省いたときは「一致する候補がありません。」 */
  emptyMessage?: string;
}

// fallback の計算で置くときの、入力欄との隙間と、画面の端から離す幅（px）。my-1 と同じ4px
const GAP = 4;
const EDGE = 4;

// コンポーザーの入力欄の上に開く、候補とコマンドのパネル。Combobox と同じく、WAI-ARIA の Combobox パターンの
// 「リストの自動補完」の形で作る。フォーカスは入力欄に置いたまま、指している候補を aria-activedescendant で伝える。
// 入力欄は使う側（Composer）が持つので、要素を anchor で受け取り、属性とキーボードの処理を外から付ける
// （docs/components/composer-panel.md の「コンポーザーパネルの作り方」）
export function ComposerPanel({
  anchor,
  open,
  label,
  options,
  onSelect,
  onClose,
  emptyMessage = "一致する候補がありません。",
}: ComposerPanelProps) {
  const id = useId();
  const listId = `${id}-list`;
  // anchor-name に使える形にする（useId の値には、名前に使えない文字が入る）
  const anchorName = `--composer-panel-${id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const popoverRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);
  // 出ているか。toggle イベントは後から届くので、先に届く beforetoggle で書き換える（Tooltip と同じ形）
  const shownRef = useRef(false);
  const optionId = (index: number) => `${id}-option-${index}`;

  // Enter キーで選ぶ候補の番号。-1 はどれも指していない。開いたときと候補が変わったときは、先頭を指す
  const [active, setActive] = useState(-1);
  const optionsKey = open ? options.map(option => option.value).join("\n") : null;
  const [prevKey, setPrevKey] = useState<string | null>(null);
  if (optionsKey !== prevKey) {
    setPrevKey(optionsKey);
    setActive(open && options.length > 0 ? 0 : -1);
  }
  const activeIndex = active < options.length ? active : -1;

  // 入力欄に、パネルを結ぶ属性と anchor-name を付け、外すときに戻す。
  // 入力欄は textarea のままにし、role="combobox" は付けない（複数行の入力欄であることを読み上げで伝え続けるため）
  useEffect(() => {
    const input = anchor.current;
    if (!input) return;
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", listId);
    input.style.setProperty("anchor-name", anchorName);
    function handleCompositionStart() {
      composingRef.current = true;
    }
    function handleCompositionEnd() {
      composingRef.current = false;
    }
    input.addEventListener("compositionstart", handleCompositionStart);
    input.addEventListener("compositionend", handleCompositionEnd);
    return () => {
      input.removeAttribute("aria-autocomplete");
      input.removeAttribute("aria-controls");
      input.removeAttribute("aria-activedescendant");
      input.style.removeProperty("anchor-name");
      input.removeEventListener("compositionstart", handleCompositionStart);
      input.removeEventListener("compositionend", handleCompositionEnd);
    };
  }, [anchor, listId, anchorName]);

  // open に合わせて出し入れする。anchor positioning に対応しないブラウザでは、出した後に高さを測って、入力欄の真上に置く
  useEffect(() => {
    const popover = popoverRef.current;
    if (!popover) return;
    const isShown = shownRef.current;
    if (!open) {
      if (isShown) popover.hidePopover();
      return;
    }
    if (!isShown) popover.showPopover();
    const input = anchor.current;
    if (!supportsAnchorPositioning() && input) {
      // my-1 の余白は anchor positioning のためのもの。計算で置くときは GAP で空ける
      popover.style.margin = "0";
      popover.style.width = `${input.getBoundingClientRect().width}px`;
      placeAboveAnchor(popover, input, { gap: GAP, edge: EDGE });
    }
    // 候補の数が変わると高さが変わるので、置き直す
  }, [open, options.length, anchor]);

  // 指している候補を、入力欄の aria-activedescendant で伝え、一覧の見えている範囲に入れる
  useEffect(() => {
    const input = anchor.current;
    if (!input) return;
    if (!open || activeIndex < 0) {
      input.removeAttribute("aria-activedescendant");
      return;
    }
    input.setAttribute("aria-activedescendant", optionId(activeIndex));
    input.ownerDocument.getElementById(optionId(activeIndex))?.scrollIntoView?.({ block: "nearest" });
    // optionId は id から決まる
  }, [open, activeIndex, anchor]);

  // 開いている間だけ、入力欄のキーボードと、入力欄から離れたことを受ける。
  // 入力欄に直接付けるので、使う側の onKeyDown（React はルートで受ける）より先に届く。
  // 受けたキーは外へ伝えず、開いている間の Enter キーで送信したり、Esc キーでダイアログを閉じたりしないようにする
  useEffect(() => {
    // textarea と input の和の型のままでは、addEventListener の型が KeyboardEvent に絞れない
    const input: HTMLElement | null = anchor.current;
    if (!open || !input) return;
    function handleKeyDown(e: KeyboardEvent) {
      // かな漢字の変換中の矢印キー、Enter キー、Esc キーは、変換の操作に使う
      if (isImeKey(e) || composingRef.current) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        // 候補がなければ、入力欄の中のカーソルの移動に任せる
        if (options.length === 0) return;
        e.preventDefault();
        e.stopPropagation();
        const direction = e.key === "ArrowDown" ? 1 : -1;
        // 端では反対の端へ回る
        setActive((activeIndex + direction + options.length) % options.length);
        return;
      }
      if (e.key === "Enter") {
        // Shift+Enter は改行に使う。指している候補がなければ、ふつうの Enter キー（送信）に任せる
        if (e.shiftKey || activeIndex < 0) return;
        e.preventDefault();
        e.stopPropagation();
        onSelect(options[activeIndex]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    // 候補を押したときは、押下でフォーカスを止めているので、ここには来ない
    function handleBlur() {
      onClose();
    }
    input.addEventListener("keydown", handleKeyDown);
    input.addEventListener("blur", handleBlur);
    return () => {
      input.removeEventListener("keydown", handleKeyDown);
      input.removeEventListener("blur", handleBlur);
    };
  }, [open, anchor, options, activeIndex, onSelect, onClose]);

  return (
    <>
      <div
        ref={popoverRef}
        popover="manual"
        onBeforeToggle={e => {
          shownRef.current = e.newState === "open";
        }}
        // 一覧を押しても、フォーカスを入力欄に残す（スクロールバーを押したときも閉じない）
        onMouseDown={e => e.preventDefault()}
        style={{ positionAnchor: anchorName } as CSSProperties}
        // 手前の層に出るので z- は付けない。面は Combobox の候補の一覧とメニューにそろえる。
        // anchor positioning では、入力欄の真上に、入力欄と同じ幅で置き、上に入らなければ下に出す
        className="inset-auto mx-0 my-1 max-h-60 w-[anchor-size(width)] overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md [position-area:block-start_span-inline-end] [position-try-fallbacks:flip-block]"
      >
        <div id={listId} role="listbox" aria-label={label}>
          {options.map((option, index) => {
            const isActive = index === activeIndex;
            return (
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                // Combobox と同じく、aria-selected は Enter キーで選ぶ候補に付ける
                aria-selected={isActive}
                data-active={isActive || undefined}
                onClick={() => onSelect(option)}
                // 候補の行は Combobox の候補と同じ高さ、余白、角の丸み、指したときの面にする
                className="flex min-h-11 cursor-default flex-col justify-center rounded-md px-4 py-2 hover:bg-secondary data-active:bg-secondary"
              >
                <span className="min-w-0 break-words text-base">{option.label}</span>
                {option.description && <span className="min-w-0 break-words text-sm text-muted-foreground">{option.description}</span>}
              </div>
            );
          })}
        </div>
        {options.length === 0 && (
          // 読み上げには、下の role="status" で伝える
          <p aria-hidden="true" className="px-4 py-2 text-sm text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </div>
      {/* 0件になったことを、フォーカスを動かさずに読み上げで伝える。中身が変わる前から置いておく */}
      <span role="status" className="sr-only">
        {open && options.length === 0 ? emptyMessage : ""}
      </span>
    </>
  );
}
