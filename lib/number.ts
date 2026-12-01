// 数値を3桁ごとに「,」で区切って書く（docs/writing/date-and-number.md の「日付、数値、単位」）
const formatter = new Intl.NumberFormat("ja-JP");

export function formatNumber(value: number): string {
  return formatter.format(value);
}
