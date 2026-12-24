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
  type ToggleEvent,
} from "react";
import { CalendarIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { Calendar, type WeekStart } from "../calendar/Calendar.js";
import { placeBelowAnchor } from "../../lib/anchor.js";
import { cn } from "../../lib/cn.js";
import { daysInMonth, formatDate, formatMonth, isDayInRange, parseDate, toDateValue } from "../../lib/date.js";

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "onBlur" | "min" | "max" | "className" | "list" | "children"
>;

export interface DatePickerProps extends NativeInputProps {
  /** 選んだ日。まだ選んでいないときと、打ち込んだ文字が日付として読めないときは null。時刻は見ない */
  value: Date | null;
  /**
   * 打ち込んだ文字が変わったときと、カレンダーで日を選んだときに呼ぶ。選択は使う側で持つ。
   * 読めない文字や、選べる範囲の外の日付のときは、date を null にし、error にどう直せばよいかの文を渡す。
   * 空にしたときは、date も error もない。エラーを出す時機は使う側で決める（docs/form/validation-timing.md）
   */
  onChange: (date: Date | null, error?: string) => void;
  /** 入力欄、カレンダーを開くボタン、開いたカレンダーのどれからも、フォーカスが外へ出たときに呼ぶ。入力を確かめる時機に使う */
  onBlur?: () => void;
  /** 選べる最初の日。これより前の日付は、カレンダーで押せず、打ち込むとエラーになる */
  min?: Date;
  /** 選べる最後の日。これより後の日付は、カレンダーで押せず、打ち込むとエラーになる */
  max?: Date;
  /** カレンダーの週の始まりの曜日。0 が日曜、1 が月曜。省いたときは日曜。アプリの中で混ぜない */
  weekStartsOn?: WeekStart;
  /** 外側の配置（余白と幅）だけに使う。入力欄ではなく、ボタンを含む外側の枠に付く */
  className?: string;
}

// 打ち込んだ文字を確かめる。空なら日付もエラーもなく、読めて範囲の中なら日付を、そうでなければエラーの文を返す
function readText(text: string, min?: Date, max?: Date): { date: Date | null; error?: string } {
  if (text.trim() === "") return { date: null };
  const parsed = parseDate(text);
  if ("error" in parsed) {
    if (parsed.error === "day") return { date: null, error: `${formatMonth(parsed.month)}は${daysInMonth(parsed.month)}日までです。` };
    // 入力例は今日の日付で書く。決まった年の例は、年が変わると古く見える
    const today = new Date();
    const example = `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`;
    return { date: null, error: `日付は、${example} のように、年、月、日の順に入力してください。` };
  }
  if (isDayInRange(parsed.date, min, max)) return { date: parsed.date };
  if (min && max) return { date: null, error: `${formatDate(min)}から${formatDate(max)}までの日付を入力してください。` };
  if (min) return { date: null, error: `${formatDate(min)}以降の日付を入力してください。` };
  return { date: null, error: `${formatDate(max!)}以前の日付を入力してください。` };
}

// 日付の入力欄。日付を打ち込むか、右端のボタンで開くカレンダー（Calendar）から選ぶ。
// カレンダーは Popover API（popover="auto"）で最前面の層に出し、フォーカスの移し方と戻し方は Popover と同じ形で自作する
// （docs/components/date-picker.md の「日付ピッカーの作り方」）。選択は使う側が value と onChange で持ち、
// 打ち込んでいる途中の文字だけを部品の中に持つ
export function DatePicker({
  value,
  onChange,
  onBlur,
  min,
  max,
  weekStartsOn,
  className,
  name,
  disabled,
  readOnly,
  autoComplete = "off",
  onCompositionStart,
  onCompositionEnd,
  style,
  ...props
}: DatePickerProps) {
  const id = useId();
  const buttonId = `${id}-button`;
  const popoverId = `${id}-calendar`;
  // anchor-name に使える形にする（useId の値には、名前に使えない文字が入る）
  const anchorName = `--date-picker-${id.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);
  const [open, setOpen] = useState(false);

  // 入力欄の文字。選んだ日は「2026年12月1日」の形で書く（docs/writing/date-and-number.md の「日付の書き方を混ぜない」）
  const [text, setText] = useState(value ? formatDate(value) : "");
  // 最後に知らせた日付。親から戻ってきた値で、打ち込んでいる途中の文字を書き換えないために使う
  const valueKey = value ? toDateValue(value) : "";
  const sentRef = useRef(valueKey);
  const [prevKey, setPrevKey] = useState(valueKey);
  if (valueKey !== prevKey) {
    setPrevKey(valueKey);
    // 外から値が変わったとき（保存した値の読み込み、フォームの取り消しなど）だけ、文字をその日付にそろえる
    if (valueKey !== sentRef.current) {
      sentRef.current = valueKey;
      setText(value ? formatDate(value) : "");
    }
  }

  // 名前のないまま描いたときに、1回だけ知らせる（Combobox と同じ形）
  const unlabeled = !props["aria-label"] && !props["aria-labelledby"] && !props.id;
  useEffect(() => {
    if (unlabeled) console.warn("DatePicker: aria-label か aria-labelledby で名前を付けるか、Field で包む");
  }, [unlabeled]);

  // カレンダーは開いている間だけ描く。開くたびに、選んだ日（なければ今日）の月から始め、Tab キーで止まる日へフォーカスを移す
  useEffect(() => {
    if (!open) return;
    const popover = popoverRef.current;
    if (!popover) return;
    // anchor positioning に対応しないブラウザでだけ、中身の大きさが決まった後に置き直し、画面の端から8pxの内側に収める
    placeBelowAnchor(popover, rootRef.current, { edge: 8 });
    popover.querySelector<HTMLButtonElement>('[role="grid"] button[tabindex="0"]')?.focus();
  }, [open]);

  function emit(nextText: string) {
    const { date, error } = readText(nextText, min, max);
    sentRef.current = date ? toDateValue(date) : "";
    onChange(date, error);
  }

  function choose(date: Date) {
    setText(formatDate(date));
    sentRef.current = toDateValue(date);
    onChange(date);
    // 閉じる前にフォーカスが中にあるので、閉じるとカレンダーを開くボタンへ戻る（handleBeforeToggle）
    popoverRef.current?.hidePopover();
  }

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    // 部品の中（入力欄、ボタン、カレンダー）でフォーカスが移っただけなら、離れたとみなさない
    if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return;
    // 読めた日付は、決まった書き方（2026年12月1日）に書き直す。読めない文字は、直せるようにそのまま残す
    const { date } = readText(text, min, max);
    if (date) setText(formatDate(date));
    onBlur?.();
  }

  function handleBeforeToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    const popover = e.currentTarget;
    const trigger = popover.ownerDocument.getElementById(buttonId);
    if (e.newState === "open") {
      // anchor positioning に対応しないブラウザでだけ、入力欄の枠の位置から計算して置く（lib/anchor.ts）
      placeBelowAnchor(popover, rootRef.current);
      return;
    }
    // 閉じる直前に、フォーカスが中にあるか、どこにもない（外の何もない所を押した）ときだけ、開いたボタンへ戻す（Popover と同じ）。
    // 外の別の入力欄やボタンを押して閉じたときは、移った先に残す
    const active = popover.ownerDocument.activeElement;
    if (!active || active === popover.ownerDocument.body || popover.contains(active)) trigger?.focus();
  }

  function handleToggle(e: ToggleEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget) return;
    setOpen(e.newState === "open");
  }

  function handlePopoverKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    // Esc キーで閉じる。Dialog の中に置いたときも、1回目の Esc キーではカレンダーだけを閉じる
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    e.stopPropagation();
    popoverRef.current?.hidePopover();
  }

  return (
    <div
      ref={rootRef}
      onBlur={handleBlur}
      // anchor positioning で、カレンダーを入力欄の枠に結ぶ
      style={{ anchorName } as CSSProperties}
      // 枠は Input と同じ見た目にし、SearchField と同じく、入力欄とボタンを1つの枠に収める。
      // ボタンの見た目（32px）は、枠の内側（42px）の上下と同じくらいの隙間で右端に置く
      className={cn(
        "flex min-h-11 w-full items-center gap-2 rounded-md border border-input bg-background pl-4 pr-1 text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50 has-aria-invalid:border-danger-icon",
        className,
      )}
    >
      <input
        type="text"
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        autoComplete={autoComplete}
        onChange={e => {
          const next = e.target.value;
          setText(next);
          // 変換中の読みでは確かめず、確定してから確かめる
          if (!composingRef.current) emit(next);
        }}
        onCompositionStart={e => {
          composingRef.current = true;
          onCompositionStart?.(e);
        }}
        onCompositionEnd={e => {
          composingRef.current = false;
          emit(e.currentTarget.value);
          onCompositionEnd?.(e);
        }}
        style={style}
        className="min-w-0 flex-1 self-stretch bg-transparent py-2 text-base outline-none disabled:cursor-not-allowed"
        {...props}
      />
      {/* フォームでは、入力欄の文字ではなく、選んだ日を 2026-12-01 の形で送る（<input type="date"> と同じ形） */}
      {name && <input type="hidden" name={name} value={valueKey} disabled={disabled} />}
      <Button
        id={buttonId}
        variant="ghost"
        size="icon-sm"
        aria-label="カレンダーから選ぶ"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        // 押せないときと書き換えられないときは開かない。Button は disabled を aria-disabled で描き、押しても何もしない
        popoverTarget={disabled || readOnly ? undefined : popoverId}
        disabled={disabled || readOnly}
        // 押したときに入力欄からフォーカスを外さない。押したボタンにフォーカスを移さないブラウザ（Safari）で、
        // 開く前に部品から離れたとみなして onBlur を呼ばないようにする。開くとフォーカスはカレンダーの日へ移る
        onMouseDown={e => e.preventDefault()}
        className="shrink-0"
      >
        <CalendarIcon aria-hidden="true" className="size-4 text-icon" />
      </Button>
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        role="dialog"
        aria-labelledby={buttonId}
        onBeforeToggle={handleBeforeToggle}
        onToggle={handleToggle}
        onKeyDown={handlePopoverKeyDown}
        style={{ positionAnchor: anchorName } as CSSProperties}
        // 手前の層に出るので z- は付けない。面は Popover にそろえる。内側の余白は、日どうしの間と同じSにし、390pxの画面にも収める。
        // anchor positioning では、入力欄の枠の真下・左端そろえに置く。下に入らなければ上に出し、横に入らなければ枠の中央にそろえる
        className="inset-auto mx-0 my-1 rounded-lg border bg-popover p-2 text-popover-foreground shadow-md [position-area:block-end_span-inline-end] [position-try-fallbacks:flip-block,block-end,block-start]"
      >
        {open && <Calendar value={value} onChange={choose} min={min} max={max} weekStartsOn={weekStartsOn} />}
      </div>
    </div>
  );
}
