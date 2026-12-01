"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import {
  addDays,
  addMonths,
  compareDays,
  formatDate,
  formatDateRange,
  formatMonth,
  formatTime,
  formatWeekday,
  isSameDay,
  monthWeeks,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekDays,
  type WeekStart,
} from "../../lib/date.js";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import { Segment, SegmentedControl } from "../segmented-control/SegmentedControl.js";

export interface CalendarEvent {
  /** 予定を見分ける値。1つの CalendarView の中で重ならない文字列にする */
  id: string;
  /** 予定の名前。時刻はここに書かず、start と end に渡す */
  title: string;
  /** 始まりの日時。終日の予定では時刻を見ない */
  start: Date;
  /** 終わりの日時。省いたときは start と同じ。何日かにまたがる予定は、またがる日ごとに出す */
  end?: Date;
  /** 終日の予定。時刻を出さず、その日の時刻のある予定より上に並べる */
  allDay?: boolean;
}

/** 表示の期間。month が月、week が週 */
export type CalendarViewMode = "month" | "week";

export interface CalendarViewProps {
  /** 表示の期間。使う側の状態（URLのクエリなど）に持つ */
  view: CalendarViewMode;
  /** 「月」「週」を選んだとき、「ほか◯件」を押したとき（week）に呼ぶ */
  onViewChange: (view: CalendarViewMode) => void;
  /** 表示する月や週に含まれる日。時刻は見ない。使う側の状態（URLのクエリなど）に持つ */
  date: Date;
  /** 「今日」、前と次の期間のボタン、「ほか◯件」を押したときに、次に表示する日の 0:00 で呼ぶ */
  onDateChange: (date: Date) => void;
  /** 表示する予定。表示している期間の外の予定は出さない */
  events: CalendarEvent[];
  /** 予定を押したとき（Enter、Space を含む）に呼ぶ。詳しい内容はダイアログかドロワーで開く。省くと、予定を押せない文字で描く */
  onEventClick?: (event: CalendarEvent) => void;
  /** 週の始まりの曜日。0 が日曜、1 が月曜。省いたときは日曜。アプリの中の Calendar と同じ値にする */
  weekStartsOn?: WeekStart;
  /** 外側の配置（余白）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// 月の表示で、1日のセルに並べる行の数。これより多いときは、(MONTH_LINES - 1) 件と「ほか◯件」にする
const MONTH_LINES = 3;

// data-day に書く、日を見分ける文字列
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

// 予定が出る最後の日。時刻のある予定が翌日の 0:00 ちょうどに終わるときは、前の日までにする
function lastDay(event: CalendarEvent): Date {
  const end = event.end ?? event.start;
  if (!event.allDay && end.getTime() > event.start.getTime() && end.getTime() === startOfDay(end).getTime()) return addDays(end, -1);
  return end;
}

interface DayEvent {
  event: CalendarEvent;
  /** その日に出す時刻（「9:00」「〜11:00」）。終日の予定と、前の日から続いて次の日まで続く予定は null */
  time: string | null;
}

// その日にかかる予定を、時刻のない予定、始まりの早い順に並べる。同じなら渡された順のまま
function eventsOn(events: CalendarEvent[], day: Date): DayEvent[] {
  return events
    .filter(event => compareDays(event.start, day) <= 0 && compareDays(lastDay(event), day) >= 0)
    .map(event => ({ event, time: timeOn(event, day) }))
    .sort((a, b) => Number(a.time !== null) - Number(b.time !== null) || a.event.start.getTime() - b.event.start.getTime());
}

function timeOn(event: CalendarEvent, day: Date): string | null {
  if (event.allDay) return null;
  if (isSameDay(event.start, day)) return formatTime(event.start);
  const end = event.end ?? event.start;
  if (isSameDay(end, day)) return `〜${formatTime(end)}`;
  return null;
}

// 押せる予定の見た目。ボタンと同じ面（secondary）とフォーカスの輪にする
const eventInteractive = "outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";
// 月の表示の予定。セルに3行を並べるため、見た目と押せる範囲を24px（WCAG 2.2 AA の下限）にし、8pxずつ離す
// （docs/layout/hit-area.md。44pxを置くと、6週の月が画面の高さを大きく超える）
const monthEventClass = "flex h-6 w-full min-w-0 items-center gap-1 rounded-md bg-secondary px-1 text-left text-sm leading-none text-secondary-foreground";
// 週の表示の予定。時刻と名前を2行に分け、押せる範囲を44px以上にする
const weekEventClass =
  "flex min-h-11 w-full flex-col items-start justify-center gap-1 rounded-md bg-secondary px-2 py-1 text-left text-secondary-foreground";
// 狭い幅の一覧の予定。時刻の列と名前を横に並べ、押せる範囲を44px以上にする
const listEventClass = "flex min-h-11 w-full items-center gap-4 rounded-md bg-secondary px-4 py-2 text-left text-sm text-secondary-foreground";

// 予定を1つ描く。onEventClick があればボタンに、なければ押せない文字にする
function EventBox({ event, onEventClick, className, children }: { event: CalendarEvent; onEventClick?: (event: CalendarEvent) => void; className: string; children: ReactNode }) {
  if (!onEventClick) return <div className={className}>{children}</div>;
  return (
    <button type="button" onClick={() => onEventClick(event)} className={cn(className, eventInteractive)}>
      {children}
    </button>
  );
}

// 日の数字。今日は primary の面で示し、aria-current="date" は外側のセルに付ける
function DayNumber({ day, today }: { day: Date; today: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-6 items-center justify-center rounded-sm text-sm tabular-nums",
        today ? "bg-primary font-semibold text-primary-foreground" : "text-foreground",
      )}
    >
      <span className="text-trim">{day.getDate()}</span>
    </span>
  );
}

// 予定を月や週で並べる、画面の区画（ブロック）。表示だけを持ち、予定の追加や移動は作らない（#66）。
// 表示の期間（view）と日（date）は使う側が持ち、部品は移りたい先を onViewChange と onDateChange で知らせる。
// 置き場所の幅が768px未満では、表を隠して、予定のある日だけを縦に並べる一覧にする（docs/layout/mobile.md）。
// 画面の幅ではなく、この部品の幅（@container）で切り替える（docs/layout/responsive.md の LAYOUT-013）
export function CalendarView({ view, onViewChange, date, onDateChange, events, onEventClick, weekStartsOn = 0, className }: CalendarViewProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  // 「ほか◯件」を押したときだけ、週の表示に移った後で、その日の列の見出しへフォーカスを移す（押したボタンが消えるため）
  const focusDay = useRef<string | null>(null);

  useEffect(() => {
    const key = focusDay.current;
    if (!key) return;
    focusDay.current = null;
    rootRef.current?.querySelector<HTMLElement>(`th[data-day="${key}"]`)?.focus();
  }, [view, date]);

  const today = startOfDay(new Date());
  const month = startOfMonth(date);
  const weekStart = startOfWeek(date, weekStartsOn);
  const days = view === "month" ? monthWeeks(month, weekStartsOn).flat().filter((day): day is Date => day !== null) : Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const title = view === "month" ? formatMonth(month) : formatDateRange(weekStart, addDays(weekStart, 6));
  const unit = view === "month" ? "月" : "週";

  function step(n: number) {
    onDateChange(view === "month" ? addMonths(month, n) : addDays(weekStart, 7 * n));
  }

  function showWeek(day: Date) {
    focusDay.current = dayKey(day);
    onViewChange("week");
    onDateChange(day);
  }

  const listDays = days.map(day => ({ day, items: eventsOn(events, day) })).filter(({ items }) => items.length > 0);

  return (
    <div ref={rootRef} className={cn("@container space-y-4", className)}>
      {/* 期間の名前と、移る操作の並び。狭い幅では、名前の下に操作の並びを折り返す */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* 期間が変わったことを読み上げで伝える（Calendar の月の名前と同じ） */}
        <p id={titleId} aria-live="polite" className="text-base font-semibold text-foreground">
          {title}
        </p>
        <div className="flex items-center gap-2">
          <Button onClick={() => onDateChange(today)}>今日</Button>
          <Button variant="ghost" size="icon" aria-label={`前の${unit}`} onClick={() => step(-1)}>
            <ChevronLeftIcon aria-hidden="true" className="size-4 text-icon" />
          </Button>
          <Button variant="ghost" size="icon" aria-label={`次の${unit}`} onClick={() => step(1)}>
            <ChevronRightIcon aria-hidden="true" className="size-4 text-icon" />
          </Button>
          <SegmentedControl aria-label="表示の期間" value={view} onChange={value => onViewChange(value as CalendarViewMode)}>
            <Segment value="month">月</Segment>
            <Segment value="week">週</Segment>
          </SegmentedControl>
        </div>
      </div>

      {/* 768px以上：月か週の表。行と列の見出しで、どの曜日の何日かを読み上げで伝える */}
      <div className="hidden @3xl:block">
        {view === "month" ? (
          <table aria-labelledby={titleId} className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                {weekDays(weekStartsOn).map(day => {
                  const weekday = formatWeekday(day);
                  return (
                    // 見た目は1文字にし、読み上げでは abbr の「月曜日」を使う
                    <th key={day.getDay()} scope="col" abbr={weekday.long} className="pb-2 text-xs font-normal text-muted-foreground">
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
                    // 月の外の日は描かない（Calendar と同じ）
                    if (!day) return <td key={i} className="border" />;
                    const items = eventsOn(events, day);
                    const isToday = isSameDay(day, today);
                    const shown = items.length > MONTH_LINES ? items.slice(0, MONTH_LINES - 1) : items;
                    const rest = items.length - shown.length;
                    return (
                      <td key={i} aria-current={isToday ? "date" : undefined} className="h-36 border p-2 align-top">
                        <DayNumber day={day} today={isToday} />
                        <span className="sr-only">{formatDate(day)}</span>
                        {items.length > 0 && (
                          <ul className="mt-2 space-y-2">
                            {shown.map(({ event, time }) => (
                              <li key={event.id}>
                                <EventBox event={event} onEventClick={onEventClick} className={monthEventClass}>
                                  {/* 読み上げの名前で時刻と名前が続かないよう、間に空白を置く（flex の中なので見た目には出ない） */}
                                  {time && (
                                    <>
                                      <span className="shrink-0 tabular-nums">{time}</span>{" "}
                                    </>
                                  )}
                                  <span className="truncate">{event.title}</span>
                                </EventBox>
                              </li>
                            ))}
                            {rest > 0 && (
                              <li>
                                {/* 残りは、その日を含む週の表示で、すべて並べる */}
                                <button
                                  type="button"
                                  onClick={() => showWeek(day)}
                                  className="flex h-6 w-full items-center rounded-md px-1 text-left text-sm leading-none text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  ほか{rest}件<span className="sr-only">。{formatDate(day)}を含む週を表示する</span>
                                </button>
                              </li>
                            )}
                          </ul>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table aria-labelledby={titleId} className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                {days.map(day => {
                  const weekday = formatWeekday(day);
                  const isToday = isSameDay(day, today);
                  return (
                    // 「ほか◯件」から移ったときにフォーカスを受けられるよう、tabIndex={-1} にする（Tabキーでは止まらない）
                    <th
                      key={dayKey(day)}
                      scope="col"
                      tabIndex={-1}
                      data-day={dayKey(day)}
                      aria-current={isToday ? "date" : undefined}
                      className="pb-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span aria-hidden="true" className="flex flex-col items-center gap-1">
                        <span className="text-xs text-muted-foreground">{weekday.narrow}</span>
                        <DayNumber day={day} today={isToday} />
                      </span>
                      <span className="sr-only">
                        {formatDate(day)}
                        {weekday.long}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                {days.map(day => {
                  const items = eventsOn(events, day);
                  return (
                    <td key={dayKey(day)} className="h-48 border p-2 align-top">
                      {items.length > 0 && (
                        <ul className="space-y-2">
                          {items.map(({ event, time }) => (
                            <li key={event.id}>
                              <EventBox event={event} onEventClick={onEventClick} className={weekEventClass}>
                                <span className="text-xs tabular-nums text-muted-foreground">{time ?? "終日"}</span>{" "}
                                <span className="text-sm break-words">{event.title}</span>
                              </EventBox>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* 768px未満：予定のある日だけを、日付の見出しと一緒に縦に並べる。7列の表は、1列が50px足らずになり、予定の名前が読めない */}
      <div className="@3xl:hidden">
        {listDays.length === 0 ? (
          <p className="text-sm text-muted-foreground">この{unit}の予定はありません。</p>
        ) : (
          <ul className="space-y-6">
            {listDays.map(({ day, items }) => {
              const isToday = isSameDay(day, today);
              return (
                <li key={dayKey(day)} aria-current={isToday ? "date" : undefined}>
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    {formatDate(day)}（{formatWeekday(day).narrow}）{isToday && <Badge>今日</Badge>}
                  </p>
                  <ul className="mt-2 space-y-2">
                    {items.map(({ event, time }) => (
                      <li key={event.id}>
                        <EventBox event={event} onEventClick={onEventClick} className={listEventClass}>
                          <span className="w-16 shrink-0 tabular-nums text-muted-foreground">{time ?? "終日"}</span>{" "}
                          <span className="min-w-0 break-words">{event.title}</span>
                        </EventBox>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
