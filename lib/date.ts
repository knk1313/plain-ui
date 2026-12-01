// 日付の計算と書き方の小さな関数（Calendar、CalendarView、DatePicker、Notification で使う）。
// 日付のライブラリは入れず、Date と Intl.DateTimeFormat だけで書く（#65。Temporal は主なブラウザの対応がそろってから移る）。
// 日付を計算する関数は、端末の時差の日付（年・月・日）だけを見て、時刻は 0:00 にそろえた新しい Date を返す。渡された Date は書き換えない

/** 週の始まりの曜日。0 が日曜、1 が月曜（Date#getDay と同じ数え方） */
export type WeekStart = 0 | 1;

// 日付を「2026年11月24日」と書く（docs/writing/date-and-number.md の「日付、数値、単位」）
const dateFormatter = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long" });
// 月を「2026年11月」と書く
const monthFormatter = new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long" });
// 曜日を「月」と「月曜日」で書く
const narrowWeekdayFormatter = new Intl.DateTimeFormat("ja-JP", { weekday: "narrow" });
const longWeekdayFormatter = new Intl.DateTimeFormat("ja-JP", { weekday: "long" });
// 年を省いた日付を「12月6日」と書く（期間の終わりの日）
const monthDayFormatter = new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric" });
// 時刻を「9:05」「14:05」のように24時間で書く（docs/writing/date-and-number.md の「日付、数値、単位」）
const timeFormatter = new Intl.DateTimeFormat("ja-JP", { hour: "numeric", minute: "2-digit", hourCycle: "h23" });

/** その日の 0:00 */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** n 日後（負の数なら前） */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/**
 * n か月後（負の数なら前）。移った先の月にその日がなければ、月末にそろえる（1月31日の1か月後は2月28日か29日）。
 * Date に任せると3月3日のように次の月へあふれるため、ここで切り詰める
 */
export function addMonths(date: Date, months: number): Date {
  const first = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const day = Math.min(date.getDate(), daysInMonth(first));
  return new Date(first.getFullYear(), first.getMonth(), day);
}

/** その月の日数 */
export function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** その月の1日 */
export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** その日を含む週の始まりの日 */
export function startOfWeek(date: Date, weekStartsOn: WeekStart): Date {
  return addDays(date, -((date.getDay() - weekStartsOn + 7) % 7));
}

/** その日を含む週の終わりの日 */
export function endOfWeek(date: Date, weekStartsOn: WeekStart): Date {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

/** 同じ日か（時刻は見ない） */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** 同じ月か */
export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** 日付の前後を比べる（時刻は見ない）。a が前なら負、同じ日なら 0、後なら正 */
export function compareDays(a: Date, b: Date): number {
  return startOfDay(a).getTime() - startOfDay(b).getTime();
}

/** min から max の間に収める。省いた端は制限しない */
export function clampDay(date: Date, min?: Date, max?: Date): Date {
  if (min && compareDays(date, min) < 0) return startOfDay(min);
  if (max && compareDays(date, max) > 0) return startOfDay(max);
  return startOfDay(date);
}

/** min から max の間（両端を含む）にあるか */
export function isDayInRange(date: Date, min?: Date, max?: Date): boolean {
  return !(min && compareDays(date, min) < 0) && !(max && compareDays(date, max) > 0);
}

/**
 * 月の日付を、週ごとの行に並べる。月の外の日は null にする。
 * 行の数は月によって4〜6になる
 */
export function monthWeeks(month: Date, weekStartsOn: WeekStart): Array<Array<Date | null>> {
  const first = startOfMonth(month);
  const last = new Date(first.getFullYear(), first.getMonth(), daysInMonth(first));
  const weeks: Array<Array<Date | null>> = [];
  for (let start = startOfWeek(first, weekStartsOn); compareDays(start, last) <= 0; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)).map(day => (isSameMonth(day, first) ? day : null)));
  }
  return weeks;
}

/** 週の始まりから並べた7つの曜日（その曜日の日付を1つずつ） */
export function weekDays(weekStartsOn: WeekStart): Date[] {
  // 2023年1月1日は日曜。そこから週の始まりの曜日まで進めて7日を並べる
  return Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 1 + weekStartsOn + i));
}

/** 「2026年11月24日」 */
export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}

/** 「2026年11月」 */
export function formatMonth(date: Date): string {
  return monthFormatter.format(date);
}

/** 曜日の1文字（「月」）と、略さない形（「月曜日」） */
export function formatWeekday(date: Date): { narrow: string; long: string } {
  return { narrow: narrowWeekdayFormatter.format(date), long: longWeekdayFormatter.format(date) };
}

/**
 * 期間を「2026年11月30日〜12月6日」と書く。終わりの日が始まりと同じ年なら、終わりの年を省く。
 * Intl.DateTimeFormat#formatRange は、実行する環境によって「2026/11/30～2026/12/06」の形になるため使わない
 */
export function formatDateRange(start: Date, end: Date): string {
  const last = start.getFullYear() === end.getFullYear() ? monthDayFormatter.format(end) : formatDate(end);
  return `${formatDate(start)}〜${last}`;
}

/** 「9:05」「14:05」 */
export function formatTime(date: Date): string {
  return timeFormatter.format(date);
}

/** parseDate の結果。読めたら date、形が違えば format、その月にない日（2月30日など）なら day と、その月の1日 */
export type ParsedDate = { date: Date } | { error: "format" } | { error: "day"; month: Date };

// 年、月、日を区切って書いた形（2026/12/1、2026-12-01、2026.12.1、2026年12月1日）。
// 全角の数字と記号は、NFKC で半角にそろえてから読む。かな漢字の変換中に入りやすい「ー」と「−」も区切りに数える
const separatedDate = /^([1-9]\d{3})\s*(?:[-/.ー−]|年)\s*(\d{1,2})\s*(?:[-/.ー−]|月)\s*(\d{1,2})\s*日?$/;
// 区切らずに8桁で書いた形（20261201）
const compactDate = /^([1-9]\d{3})(\d{2})(\d{2})$/;

/**
 * 打ち込んだ文字を日付として読む（DatePicker で使う）。年は4桁、月と日は1桁か2桁で、年、月、日の順に書いた形だけを読む。
 * 前後の空白は無視する。空の文字は読まず、format を返す（空かどうかは使う側で先に見る）
 */
export function parseDate(text: string): ParsedDate {
  const normalized = text.normalize("NFKC").trim();
  const match = separatedDate.exec(normalized) ?? compactDate.exec(normalized);
  if (!match) return { error: "format" };
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (month < 1 || month > 12 || day < 1) return { error: "format" };
  const first = new Date(year, month - 1, 1);
  if (day > daysInMonth(first)) return { error: "day", month: first };
  return { date: new Date(year, month - 1, day) };
}

/** フォームで送る形（2026-12-01）。ネイティブの <input type="date"> の値と同じ形にする */
export function toDateValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 日付と時刻を「2026年11月24日 14:05」と書く（docs/writing/date-and-number.md の「日付、数値、単位」）
const dateTimeFormatter = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeStyle: "short" });

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;

/** 「2026年11月24日 14:05」 */
export function formatDateTime(date: Date): string {
  return dateTimeFormatter.format(date);
}

/**
 * 時刻を、24時間以内なら今からの時間（「3分前」「5時間前」）で、それより前なら「2026年11月24日 14:05」で書く
 * （docs/writing/date-and-number.md の「日付、数値、単位」）。
 * 1分に満たないときと、端末の時計のずれで now より後になったときは「たった今」にする。
 * Intl.RelativeTimeFormat の ja-JP は「3 分前」と数と単位の間を空けるため、使わずに組み立てる
 */
export function formatRelativeTime(date: Date, now: Date): string {
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < minute) return "たった今";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)}分前`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)}時間前`;
  return formatDateTime(date);
}
