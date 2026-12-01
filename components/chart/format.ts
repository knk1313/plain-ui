import { formatNumber } from "../../lib/number.js";

// 値を、単位を付けて書く（docs/writing/date-and-number.md の「日付、数値、単位」）。
// 3桁ごとに「,」で区切る。「%」と、日本語の助数詞（「件」「万円」）は数値に続け、単位の記号（「MB」）は半角スペースを入れる
export function formatValue(value: number | null, unit?: string): string {
  if (value === null || !Number.isFinite(value)) return "値なし";
  const number = formatNumber(value);
  if (!unit) return number;
  return /^[A-Za-z]/.test(unit) ? `${number} ${unit}` : `${number}${unit}`;
}

// 値の軸の名前。単位があれば括弧で付ける。名前がなく単位だけのときは「単位：件」にする
export function axisTitle(valueLabel?: string, unit?: string): string | undefined {
  if (valueLabel) return unit ? `${valueLabel}（${unit}）` : valueLabel;
  return unit ? `単位：${unit}` : undefined;
}
