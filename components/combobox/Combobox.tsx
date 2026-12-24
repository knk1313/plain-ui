"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ToggleEvent,
} from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { placeBelowAnchor, supportsAnchorPositioning } from "../../lib/anchor.js";
import { cn } from "../../lib/cn.js";
import { isImeKey } from "../../lib/ime.js";
import { inputClassName } from "../input/inputStyle.js";

export interface ComboboxOption {
  /** 選んだときに onChange で受け取る値。フォームでは name の値として送る */
  value: string;
  /** 候補の一覧と入力欄に出す名前。絞り込みにも使う */
  label: string;
  /**
   * 選べなくする。一覧には残し、押しても、矢印キーでも選べない（aria-disabled）。
   * 権限がなくて選べないときは、隠すか残すかを docs/interaction/permissions.md の権限で決める
   */
  disabled?: boolean;
}

/** 候補の絞り方。入力した語（前後の空白を除いたもの）に合う候補なら true を返す */
export type ComboboxFilter = (option: ComboboxOption, query: string) => boolean;

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "role" | "value" | "defaultValue" | "onChange" | "className" | "list" | "children"
>;

export interface ComboboxProps extends NativeInputProps {
  /** 候補。並べた順に出す */
  options: ComboboxOption[];
  /** 選んでいる候補の value。何も選んでいないときは null。省いたときは、部品の中に持つ */
  value?: string | null;
  /** value を省いたときの、初めに選んでおく候補の value */
  defaultValue?: string | null;
  /** 選んだ候補が変わったときに、新しい value で呼ぶ。入力欄を空にして離れたときは null で呼ぶ */
  onChange?: (value: string | null) => void;
  /** 候補の絞り方。省いたときは、名前の部分一致（全角と半角、大文字と小文字を区別しない） */
  filter?: ComboboxFilter;
  /** 合う候補が0件のときに出す文。省いたときは「一致する候補がありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う。入力欄ではなく、矢印のアイコンを含む外側の要素に付く */
  className?: string;
}

// 全角と半角、大文字と小文字をそろえる
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

// 既定の絞り方：名前の部分一致
const includesFilter: ComboboxFilter = (option, query) => normalize(option.label).includes(normalize(query));

// from から direction の向きに、選べる候補を探して番号を返す。端では反対の端へ回る。選べる候補がなければ -1。
// from に -1 を渡すと先頭から、list.length を渡すと末尾から探す
function stepEnabled(list: ComboboxOption[], from: number, direction: 1 | -1): number {
  const n = list.length;
  for (let i = 1; i <= n; i++) {
    const j = (((from + direction * i) % n) + n) % n;
    if (!list[j]!.disabled) return j;
  }
  return -1;
}

// 選べる候補のうち、矢印の向きで最初か最後の番号
function edgeEnabled(list: ComboboxOption[], direction: 1 | -1): number {
  return stepEnabled(list, direction === 1 ? -1 : list.length, direction);
}

// 入力して候補を絞り、1つを選ぶ入力欄。WAI-ARIA の Combobox パターン（リストの自動補完、選ぶのは利用者）で作る。
// フォーカスは入力欄に置いたまま、選んでいる候補を aria-activedescendant で伝える。
// 候補の一覧は popover="manual" で最前面の層に出し、入力欄から離れたときに閉じる（docs/components/combobox.md の「コンボボックス」）
export function Combobox({
  options,
  value,
  defaultValue = null,
  onChange,
  filter = includesFilter,
  emptyMessage = "一致する候補がありません。",
  className,
  name,
  disabled,
  readOnly,
  onKeyDown,
  onBlur,
  onClick,
  onCompositionStart,
  onCompositionEnd,
  style,
  ...props
}: ComboboxProps) {
  const id = useId();
  const listId = `${id}-list`;
  // anchor-name に使える形にする（useId の値には、名前に使えない文字が入る）
  const anchorName = `--combobox-${id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);

  const [internal, setInternal] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : internal;
  const selectedLabel = options.find(option => option.value === selected)?.label ?? "";

  // 入力欄の文字と、絞り込みに使う語。変換中は入力欄の文字だけが変わり、語は確定してから変える
  const [text, setText] = useState(selectedLabel);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // 候補の一覧の中で、Enter キーで選ぶ候補（絞った後の並びの番号）。-1 はどれも指していない
  const [active, setActive] = useState(-1);
  // 候補の一覧の名前。入力欄のラベル（Field）から、開くときに読む
  const [listName, setListName] = useState<string | undefined>(undefined);

  // 選んだ候補が外から変わったとき（value の書き換え、候補の読み込み）は、入力欄の文字をその名前にそろえる
  const [prevLabel, setPrevLabel] = useState(selectedLabel);
  if (selectedLabel !== prevLabel) {
    setPrevLabel(selectedLabel);
    setText(selectedLabel);
    setQuery("");
  }

  // 語が空なら、すべての候補を出す
  const trimmed = query.trim();
  const filtered = trimmed === "" ? options : options.filter(option => filter(option, trimmed));
  const optionId = (option: ComboboxOption) => `${id}-option-${options.indexOf(option)}`;
  const activeOption = open && active >= 0 ? filtered[active] : undefined;

  // 名前のないまま描いたときに、1回だけ知らせる（SearchField と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("Combobox: aria-label か aria-labelledby で名前を付けるか、Field で包む");
  }, [unlabeled]);

  // 矢印キーで移った候補が、一覧の見えている範囲に入るようにする
  useEffect(() => {
    if (!activeOption) return;
    const element = popoverRef.current?.ownerDocument.getElementById(optionId(activeOption));
    element?.scrollIntoView?.({ block: "nearest" });
    // optionId は id と options から決まるので、activeOption だけを見ればよい
  }, [activeOption]);

  function show(nextActive: number) {
    // 書き換えられない入力欄でも、押したときと矢印キーのイベントは届く。一覧を開かず、選び直せないようにする
    if (readOnly) return;
    setActive(nextActive);
    const popover = popoverRef.current;
    if (!popover || open) return;
    const input = inputRef.current;
    setListName(props["aria-label"] ?? input?.labels?.[0]?.textContent ?? undefined);
    popover.showPopover();
  }

  function hide() {
    if (open) popoverRef.current?.hidePopover();
  }

  function choose(option: ComboboxOption) {
    // 選べない候補は、押しても選ばない。一覧も閉じない
    if (option.disabled) return;
    if (value === undefined) setInternal(option.value);
    if (option.value !== selected) onChange?.(option.value);
    // 同じ候補を選び直したときは、外から名前が変わらないので、ここで入力欄をそろえる
    setText(option.label);
    setQuery("");
    hide();
  }

  // 入力欄の文字を、選んでいる候補の名前に戻す
  function revert() {
    setText(selectedLabel);
    setQuery("");
  }

  // 入力欄から離れたときに、入力した文字を確かめる。空なら選ぶのをやめ、名前とそろう候補があればそれを選び、
  // どちらでもなければ、選んでいる候補の名前に戻す。候補にない値を残さない
  function commit() {
    const typed = normalize(text.trim());
    if (typed === normalize(selectedLabel)) {
      revert();
      return;
    }
    if (typed === "") {
      if (value === undefined) setInternal(null);
      if (selected !== null) onChange?.(null);
      setText("");
      setQuery("");
      return;
    }
    // 選べない候補の名前を打っても、選ばない
    const match = options.find(option => !option.disabled && normalize(option.label) === typed);
    if (match) choose(match);
    else revert();
  }

  // 語で絞り直したときは、合う候補のうち、選べる先頭を指す。Enter キーですぐに選べるようにする
  function narrow(next: string) {
    setQuery(next);
    const word = next.trim();
    setActive(word === "" ? -1 : edgeEnabled(options.filter(option => filter(option, word)), 1));
  }

  // 開くときは、選んでいる候補を指す。どれも選んでいなければ、矢印の向きで、選べる最初か最後の候補を指す
  function showAll(direction: 1 | -1) {
    setQuery("");
    const index = options.findIndex(option => option.value === selected && !option.disabled);
    show(index >= 0 ? index : edgeEnabled(options, direction));
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    // かな漢字の変換中の矢印キー、Enter キー、Esc キーは、変換の操作に使う
    if (isImeKey(e.nativeEvent) || composingRef.current) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const direction = e.key === "ArrowDown" ? 1 : -1;
      if (!open) {
        // 入力した語があれば、その語で絞ったまま開く
        if (trimmed === "") showAll(direction);
        else show(edgeEnabled(filtered, direction));
        return;
      }
      // 選べない候補は飛ばす。端では反対の端へ回る
      const next = active < 0 ? edgeEnabled(filtered, direction) : stepEnabled(filtered, active, direction);
      if (next >= 0) setActive(next);
      return;
    }
    if (e.key === "Enter") {
      if (!open) return;
      // 開いている間は、フォームを送信しない
      e.preventDefault();
      if (activeOption) choose(activeOption);
      return;
    }
    if (e.key === "Escape") {
      if (!open) return;
      // 一覧だけを閉じ、入力した文字を取り消す。ダイアログの中でも、1回目の Esc キーではダイアログを閉じない
      e.preventDefault();
      e.stopPropagation();
      revert();
      hide();
    }
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    onBlur?.(e);
    // 候補を押したときは、押下でフォーカスを止めているので、ここには来ない
    hide();
    commit();
  }

  function handleClick(e: MouseEvent<HTMLInputElement>) {
    onClick?.(e);
    if (!open) showAll(1);
  }

  function handleBeforeToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.newState !== "open") return;
    const popover = e.currentTarget;
    const input = inputRef.current;
    // anchor positioning に対応しないブラウザでだけ、入力欄の位置から計算して置き、幅を入力欄にそろえる（lib/anchor.ts）
    placeBelowAnchor(popover, input);
    if (!supportsAnchorPositioning() && input) popover.style.width = `${input.getBoundingClientRect().width}px`;
  }

  function handleToggle(e: ToggleEvent<HTMLDivElement>) {
    setOpen(e.newState === "open");
  }

  return (
    <div className={cn("relative", className)}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOption ? optionId(activeOption) : undefined}
        autoComplete="off"
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        onChange={e => {
          const next = e.target.value;
          setText(next);
          if (!open) show(-1);
          // 変換中の読みでは絞らず、確定してから絞る
          if (composingRef.current) return;
          narrow(next);
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onClick={handleClick}
        onCompositionStart={e => {
          composingRef.current = true;
          onCompositionStart?.(e);
        }}
        onCompositionEnd={e => {
          composingRef.current = false;
          narrow(e.currentTarget.value);
          onCompositionEnd?.(e);
        }}
        // anchor positioning で、候補の一覧を入力欄に結ぶ
        style={{ ...style, anchorName } as CSSProperties}
        // 見た目は Select の閉じた状態と同じく、inputStyle.ts の picker の形にする。peer は右端の矢印を無効のときに薄くするため
        className={inputClassName("picker", "peer")}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden="true"
        // 押した位置が入力欄に届くように、アイコンは押下を受けない。入力欄を押すと一覧が開く
        className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-icon peer-disabled:opacity-50"
      />
      {/* フォームでは、入力欄の文字ではなく、選んだ候補の value を送る */}
      {name && <input type="hidden" name={name} value={selected ?? ""} disabled={disabled} />}
      <div
        ref={popoverRef}
        popover="manual"
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        // 一覧を押しても、フォーカスを入力欄に残す（スクロールバーを押したときも閉じない）
        onMouseDown={e => e.preventDefault()}
        style={{ positionAnchor: anchorName } as CSSProperties}
        // 手前の層に出るので z- は付けない。面は Select の開いたリストとメニューにそろえる。
        // anchor positioning では、入力欄の真下に、入力欄と同じ幅で置き、下に入らなければ上に出す
        className="inset-auto mx-0 my-1 max-h-60 w-[anchor-size(width)] overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block]"
      >
        <div id={listId} role="listbox" aria-label={props["aria-labelledby"] ? undefined : listName} aria-labelledby={props["aria-labelledby"]}>
          {filtered.map(option => {
            const isActive = option === activeOption;
            const isSelected = option.value === selected;
            return (
              <div
                key={option.value}
                id={optionId(option)}
                role="option"
                // WAI-ARIA の Combobox パターンに沿い、aria-selected は Enter キーで選ぶ候補に付ける。
                // 選んでいる候補は、入力欄の文字とチェックの印で示す
                aria-selected={isActive}
                // 選べない候補も一覧に残し、選べないことを読み上げで伝える（矢印キーでは止まらない）
                aria-disabled={option.disabled || undefined}
                data-active={isActive || undefined}
                onClick={() => choose(option)}
                // 選択肢は Select の開いたリストの選択肢と同じ高さ、余白、角の丸み、指したときの面にする。
                // 選べない候補は、指したときの面を出さず、名前を薄くする（docs/interaction/states.md の押せない状態）
                className="flex min-h-11 cursor-default items-center gap-2 rounded-md px-4 py-2 text-base hover:bg-secondary data-active:bg-secondary aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent"
              >
                <CheckIcon aria-hidden="true" className={cn("size-4 shrink-0 text-icon", !isSelected && "invisible")} />
                <span className={cn("min-w-0 break-words", option.disabled && "opacity-50")}>{option.label}</span>
              </div>
            );
          })}
        </div>
        {filtered.length === 0 && (
          // 読み上げには、下の role="status" で伝える
          <p aria-hidden="true" className="px-4 py-2 text-sm text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </div>
      {/* 0件になったことを、フォーカスを動かさずに読み上げで伝える。中身が変わる前から置いておく */}
      <span role="status" className="sr-only">
        {open && filtered.length === 0 ? emptyMessage : ""}
      </span>
    </div>
  );
}
