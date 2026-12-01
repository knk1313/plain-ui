// タブの並びのうち、横幅に入りきらないタブを決める。幅を測る処理（DOM）から切り離し、測った幅を渡して確かめられるようにする。
// components/index.ts からは書き出さない（部品の内部で使う）

export interface FitTabsInput {
  /** タブの並びに使える幅（「その他のタブ」のボタンを含む、外側の幅） */
  available: number;
  /** タブごとの幅。並びの順 */
  tabs: number[];
  /** 「その他のタブ」のボタンの幅 */
  more: number;
  /** 選択中のタブの位置。どのタブにも当たらないときは -1 */
  selected: number;
}

// 小数のpxの丸めで出る差は、入りきるものとして扱う
const tolerance = 0.5;

/**
 * 「その他のタブ」のメニューにまとめるタブの位置を、並びの順で返す。すべて入りきるときは空の配列を返す。
 * - 先頭から順に、「その他のタブ」のボタンの幅を残して入るだけ並べ、残りをメニューにまとめる
 * - 選択中のタブは、メニューに入れない。入りきらない位置にあるときは、見えている末尾のタブと入れ替えて並びの末尾に出す
 * - メニューの項目が1つだけになるときは、もう1つ見えているタブをまとめる（操作が1つのメニューは作らない）。
 *   まとめられるタブがほかにないときは、メニューを作らずにすべて並べる
 */
export function fitTabs({ available, tabs, more, selected }: FitTabsInput): number[] {
  const total = tabs.reduce((sum, width) => sum + width, 0);
  if (total <= available + tolerance) return [];

  const budget = available - more + tolerance;
  // 先頭から入るだけ並べる
  let count = 0;
  let used = 0;
  while (count < tabs.length && used + tabs[count]! <= budget) {
    used += tabs[count]!;
    count += 1;
  }

  const visible = new Set<number>();
  for (let i = 0; i < count; i += 1) visible.add(i);
  // 選択中のタブが入りきらない位置にあるときは、入るまで末尾のタブを外し、選択中のタブを出す
  if (selected >= count) {
    const selectedWidth = tabs[selected]!;
    while (count > 0 && used + selectedWidth > budget) {
      count -= 1;
      used -= tabs[count]!;
      visible.delete(count);
    }
    visible.add(selected);
  }

  const hidden = tabs.map((_, i) => i).filter(i => !visible.has(i));
  if (hidden.length === 1) {
    // 見えているタブのうち、選択中ではない末尾のタブも、メニューにまとめる
    const extra = [...visible].filter(i => i !== selected).pop();
    if (extra === undefined) return [];
    return [...hidden, extra].sort((a, b) => a - b);
  }
  return hidden;
}
