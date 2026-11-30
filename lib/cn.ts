// クラス名をつなぐ。偽の値（false、undefined、空の文字列）は捨てる。
// 部品の見た目は上書きさせない決まりなので、クラスの競合を解く処理は持たない。
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
