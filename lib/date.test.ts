import { addMonths, monthWeeks } from "./date.js";

describe("date", () => {
  it("monthWeeks は、月を4〜6行に並べ、月の外の日を null にする", () => {
    // 2026年2月は日曜に始まり28日なので、日曜始まりではちょうど4行
    expect(monthWeeks(new Date(2026, 1, 10), 0)).toHaveLength(4);
    // 2026年8月は土曜に始まり31日なので、日曜始まりでは6行
    const august = monthWeeks(new Date(2026, 7, 1), 0);
    expect(august).toHaveLength(6);
    expect(august[0]!.slice(0, 6).every(d => d === null)).toBe(true);
    expect(august[5]!.map(d => d?.getDate() ?? null)).toEqual([30, 31, null, null, null, null, null]);
  });

  it("addMonths は、移った先にない日を月末にそろえ、うるう年を数える", () => {
    expect(addMonths(new Date(2028, 0, 31), 1)).toEqual(new Date(2028, 1, 29));
    expect(addMonths(new Date(2026, 2, 31), -1)).toEqual(new Date(2026, 1, 28));
    expect(addMonths(new Date(2026, 10, 15), 14)).toEqual(new Date(2028, 0, 15));
  });
});
