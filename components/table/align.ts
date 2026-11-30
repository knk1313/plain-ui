// 見出しのセルの揃え。使う側が揃え（text-center、text-right）を渡したときは、既定の text-left を付けない。
// cn はクラスの競合を解かないので、両方を付けると CSS の順番で text-left が勝ってしまう
export function headerAlign(className: string | undefined): string {
  return /(^|\s)text-(left|center|right)(\s|$)/.test(className ?? "") ? "" : "text-left";
}
