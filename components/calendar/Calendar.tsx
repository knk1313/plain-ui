"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import {
  addDays,
  addMonths,
  clampDay,
  compareDays,
  endOfWeek,
  formatDate,
  formatMonth,
  formatWeekday,
  isDayInRange,
  isSameDay,
  monthWeeks,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekDays,
  type WeekStart,
} from "../../lib/date.js";
import { buttonClassName } from "../button/buttonStyle.js";

export type { WeekStart } from "../../lib/date.js";

export interface CalendarProps {
  /** 選んだ日。まだ選んでいないときは null。時刻は見ない */
  value: Date | null;
  /** 日を押したとき（Enter、Space を含む）に、その日の 0:00 の Date で呼ぶ。選択は使う側で持つ */
  onChange: (date: Date) => void;
  /** 選べる最初の日。これより前の日は押せず、矢印キーでも移らない */
  min?: Date;
  /** 選べる最後の日。これより後の日は押せず、矢印キーでも移らない */
  max?: Date;
  /** 週の始まりの曜日。0 が日曜、1 が月曜。省いたときは日曜（日本の既定）。アプリの中で混ぜない */
  weekStartsOn?: WeekStart;
  /** 何の日付を選ぶかの名前（「期限」など）。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 外側の配置（余白）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// data-date に書く、日を見分ける文字列
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

// 月を移るボタン。端の月では押しても何もしないが、disabled にはせず aria-disabled にする。
// disabled にすると、続けて押していたボタンからフォーカスが外れ、画面の先頭に飛ぶ（Button の pending と同じ考え方）
const stepClass = cn(buttonClassName("ghost", "icon"), "aria-disabled:cursor-not-allowed aria-disabled:opacity-50");

// 日のボタン。押せる範囲を44×44pxにする（docs/layout/hit-area.md の押せる範囲）
const dayBase =
  "inline-flex size-11 items-center justify-center rounded-md border text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
// 選択中は primary の面で示し、aria-selected でも伝える
const daySelected = "bg-primary text-primary-foreground hover:bg-primary/90";
const dayDefault = "text-foreground enabled:hover:bg-secondary";
// 今日は枠線で示し、aria-current="date" でも伝える。選択中の面と重ねられるよう、面の色は使わない。
// 枠線の色は1つの要素に1つだけ付ける（cn はクラスの競合を解かない）
const dayToday = "border-foreground";
const dayNotToday = "border-transparent";

// 日付カレンダー。月の日付を表（role="grid"）で並べ、矢印キーで日を移る。
// キーボードの操作は、WAI-ARIA APG の Date Picker Dialog の中の grid に合わせる（docs/components/calendar.md の「日付カレンダーの作り方」）。
// 選択は使う側が value と onChange で持つ。どの日にフォーカスがあるか（表示している月）だけを部品の中に持つ
export function Calendar({ value, onChange, min, max, weekStartsOn = 0, className, ...props }: CalendarProps) {
  const labelId = useId();
  const gridRef = useRef<HTMLTableElement>(null);
  // フォーカスのある日。表示する月は、この日の月にする。選べる範囲の外には置かない
  const [focused, setFocused] = useState(() => clampDay(value ?? new Date(), min, max));
  // 矢印キーで移ったときだけ、描いた後に日のボタンへフォーカスを移す（月を移るボタンを押したときは、ボタンに残す）
  const moveFocus = useRef(false);

  // 選択が外から変わったら（入力欄に打ち込んだ日付など）、その日の月を出す
  const valueTime = value?.getTime();
  useEffect(() => {
    if (valueTime !== undefined) setFocused(clampDay(new Date(valueTime), min, max));
    // min と max が変わっただけでは、見ている月を動かさないので、依存に入れない
  }, [valueTime]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${dayKey(focused)}"]`)?.focus();
  }, [focused]);

  const today = startOfDay(new Date());
  const month = startOfMonth(focused);
  const prevDisabled = Boolean(min && compareDays(addDays(month, -1), min) < 0);
  const nextDisabled = Boolean(max && compareDays(addMonths(month, 1), max) > 0);

  function stepMonth(months: number, disabled: boolean) {
    if (disabled) return;
    setFocused(clampDay(addMonths(focused, months), min, max));
  }

  function onKeyDown(event: KeyboardEvent<HTMLTableElement>) {
    if (!(event.target instanceof HTMLButtonElement)) return;
    // Alt+← や ⌘← は、ブラウザの「戻る」に使う（TagGroup と同じ）
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const years = event.shiftKey ? 12 : 1;
    const next = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => startOfWeek(focused, weekStartsOn),
      End: () => endOfWeek(focused, weekStartsOn),
      // Shift を押しながらなら、1年ずつ移る（APG の Shift + Page Up / Page Down）
      PageUp: () => addMonths(focused, -years),
      PageDown: () => addMonths(focused, years),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    moveFocus.current = true;
    const target = clampDay(next(), min, max);
    if (isSameDay(target, focused)) {
      // 選べる範囲の端で止まったときも、フォーカスは今の日に保つ
      moveFocus.current = false;
      return;
    }
    setFocused(target);
  }

  const named = Boolean(props["aria-label"] || props["aria-labelledby"]);

  return (
    <div role={named ? "group" : undefined} {...props} className={cn("w-fit", className)}>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="前の月"
          aria-disabled={prevDisabled || undefined}
          onClick={() => stepMonth(-1, prevDisabled)}
          className={stepClass}
        >
          <ChevronLeftIcon aria-hidden="true" className="size-4 text-icon" />
        </button>
        {/* 月が変わったことを読み上げで伝える（APG の Date Picker Dialog と同じく、見出しの文字を aria-live にする） */}
        <div id={labelId} aria-live="polite" className="text-sm font-semibold text-foreground">
          {formatMonth(month)}
        </div>
        <button
          type="button"
          aria-label="次の月"
          aria-disabled={nextDisabled || undefined}
          onClick={() => stepMonth(1, nextDisabled)}
          className={stepClass}
        >
          <ChevronRightIcon aria-hidden="true" className="size-4 text-icon" />
        </button>
      </div>
      {/* ネイティブの表に role="grid" を付ける。日どうしは border-spacing で8px離す（docs/layout/hit-area.md の LAYOUT-031）。
          表の外側にも付く8pxは、上は月の行との間に使い、左右と下は負の余白で打ち消す */}
      {/* lint-ignore SPACING-003 ずれの補正ではなく、border-spacing が表の外側にも付ける8pxを打ち消す（LAYOUT-031 の日どうしの間隔を保つため。docs/spacing/scale.md の例外） */}
      <table ref={gridRef} role="grid" aria-labelledby={labelId} onKeyDown={onKeyDown} className="-mx-2 -mb-2 border-separate border-spacing-2">
        <thead>
          <tr>
            {weekDays(weekStartsOn).map(day => {
              const weekday = formatWeekday(day);
              return (
                // 見た目は1文字にし、読み上げでは abbr の「月曜日」を使う
                <th key={day.getDay()} scope="col" abbr={weekday.long} className="h-8 w-11 p-0 text-xs font-normal text-muted-foreground">
                  {weekday.narrow}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month, weekStartsOn).map(week => (
            <tr key={dayKey(week.find(day => day !== null)!)}>
              {week.map((day, i) => {
                // 月の外の日は描かない。矢印キーで移ると、その月を出す
                if (!day) return <td key={i} className="p-0" />;
                const selected = value !== null && isSameDay(day, value);
                const isToday = isSameDay(day, today);
                return (
                  <td key={i} aria-selected={selected || undefined} className="p-0">
                    <button
                      type="button"
                      data-date={dayKey(day)}
                      // roving tabindex：Tabキーで止まるのはフォーカスのある日だけ。ほかの日へは矢印キーで移る
                      tabIndex={isSameDay(day, focused) ? 0 : -1}
                      disabled={!isDayInRange(day, min, max)}
                      aria-label={formatDate(day)}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => {
                        setFocused(day);
                        onChange(day);
                      }}
                      className={cn(dayBase, selected ? daySelected : dayDefault, isToday ? dayToday : dayNotToday)}
                    >
                      {/* 数字の字の箱で中央にそろえる。行の箱のままだと、字が中央より1px下に描かれる */}
                      <span className="text-trim">{day.getDate()}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
