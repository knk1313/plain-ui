// ファイルの大きさを「12.8 MB」のように書く（docs/writing/date-and-number.md の「日付、数値、単位」）。
// 1,024 ごとに単位を上げ、小数は必要な桁だけ（1桁まで）書く。数値と単位の記号の間には半角スペースを入れる
const formatter = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 });
const units = ["B", "KB", "MB", "GB", "TB"] as const;

export function formatFileSize(bytes: number): string {
  let value = Math.max(bytes, 0);
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatter.format(value)} ${units[unit]}`;
}
