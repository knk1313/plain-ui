import { formatValue, axisTitle } from "./format.js";
import { alignedTicks, hasValues, labelLayout, niceTicks, textWidth, truncate, valueRange } from "./scale.js";
import { BAR_GAP, LABEL_GAP, groupGap } from "./spacing.js";
import { layoutScatterPlot } from "./Axis.js";

describe("niceTicks", () => {
  it("0 を含め、区切りのよい間隔で分ける", () => {
    expect(niceTicks(120, 243, 5)).toEqual([0, 50, 100, 150, 200, 250]);
  });

  it("負の値があれば、0 をまたいで分ける", () => {
    expect(niceTicks(-30, 70, 4)).toEqual([-50, -25, 0, 25, 50, 75]);
  });

  it("値がすべて0のときも、2つ以上の目盛りを返す", () => {
    expect(niceTicks(0, 0, 4).length).toBeGreaterThanOrEqual(2);
  });

  it("includeZero を false にすると、0 を含めずに値の範囲で分ける", () => {
    expect(niceTicks(420, 500, 4, false)).toEqual([420, 440, 460, 480, 500]);
    expect(niceTicks(-500, -420, 4, false)).toEqual([-500, -480, -460, -440, -420]);
  });

  it("小数の誤差を目盛りに残さない", () => {
    expect(niceTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});

describe("alignedTicks", () => {
  it("左右の軸の目盛りの数をそろえ、どちらも 0 から始める", () => {
    const [left, right] = alignedTicks([0, 243], [0, 93], 5);
    expect(left).toEqual([0, 50, 100, 150, 200, 250]);
    expect(right).toEqual([0, 20, 40, 60, 80, 100]);
  });

  it("0 より下の目盛りの数もそろえ、0 の線を同じ高さにする", () => {
    const [left, right] = alignedTicks([0, 200], [-10, 30], 4);
    expect(left.length).toBe(right.length);
    expect(left.indexOf(0)).toBe(right.indexOf(0));
    expect(right[0]).toBeLessThanOrEqual(-10);
    expect(right[right.length - 1]).toBeGreaterThanOrEqual(30);
  });

  it("値がすべて0の軸も、ほかの軸と同じ数の目盛りにする", () => {
    const [left, right] = alignedTicks([0, 120], [0, 0], 4);
    expect(right.length).toBe(left.length);
  });
});

describe("valueRange と hasValues", () => {
  it("null を除いて、最小と最大を返す", () => {
    expect(valueRange([{ name: "a", values: [3, null, -2] }, { name: "b", values: [10] }])).toEqual([-2, 10]);
  });

  it("項目がないときと、値がすべて null のときは、値がないとする", () => {
    expect(hasValues([], [{ name: "a", values: [] }])).toBe(false);
    expect(hasValues(["4月"], [{ name: "a", values: [null] }])).toBe(false);
    expect(hasValues(["4月"], [{ name: "a", values: [0] }])).toBe(true);
  });
});

describe("文字の幅", () => {
  it("漢字とかなは1文字を字の大きさ、英数字は0.6倍で見積もる", () => {
    expect(textWidth("4月", 10)).toBe(16);
  });

  it("幅に収まらない文字を「…」で切り詰める", () => {
    expect(truncate("社内規程と運用マニュアル", 60)).toBe("社内規程…");
    expect(truncate("4月", 60)).toBe("4月");
  });

  it("名前が帯に収まらないときは、間引いて出す", () => {
    expect(labelLayout(["4月", "5月"], 100)).toEqual({ step: 1, maxWidth: 92 });
    expect(labelLayout(["11/16", "11/17", "11/18"], 20).step).toBeGreaterThan(1);
  });
});

describe("値の書き方", () => {
  it("3桁ごとに区切り、助数詞と%は続け、単位の記号は半角スペースを入れる", () => {
    expect(formatValue(1204, "件")).toBe("1,204件");
    expect(formatValue(75, "%")).toBe("75%");
    expect(formatValue(12.8, "MB")).toBe("12.8 MB");
    expect(formatValue(null, "件")).toBe("値なし");
  });

  it("値の軸の名前に、単位を括弧で付ける", () => {
    expect(axisTitle("問い合わせの数", "件")).toBe("問い合わせの数（件）");
    expect(axisTitle(undefined, "件")).toBe("単位：件");
    expect(axisTitle()).toBeUndefined();
  });
});

describe("棒の群どうしの間", () => {
  it("L、M、S のうち、帯の幅の1/3以下で最も大きい段にする", () => {
    expect(groupGap(200)).toBe(24);
    expect(groupGap(72)).toBe(24);
    expect(groupGap(71)).toBe(16);
    expect(groupGap(48)).toBe(16);
    expect(groupGap(47)).toBe(8);
    expect(groupGap(10)).toBe(8);
  });

  it("群の中の棒どうしの間より、いつも広い", () => {
    for (const band of [10, 30, 60, 120, 300]) expect(groupGap(band)).toBeGreaterThan(BAR_GAP);
  });
});

describe("横の値の軸（散布図）", () => {
  it("0 から始め、目盛りの値が重ならないように、狭い幅では目盛りを減らす", () => {
    const wide = layoutScatterPlot([450, 1200], [800, 3400], 600, 240);
    expect(wide.xScale.ticks[0]).toBe(0);
    const narrow = layoutScatterPlot([450, 120000], [800, 3400], 160, 240);
    const step = narrow.plot.width / (narrow.xScale.ticks.length - 1);
    expect(step).toBeGreaterThanOrEqual(textWidth("120,000") + LABEL_GAP);
  });
  it("両端の目盛りの値が、svg の外へはみ出さない", () => {
    const { plot, xScale } = layoutScatterPlot([0, 120000], [0, 10], 400, 240);
    const last = xScale.ticks[xScale.ticks.length - 1];
    expect(plot.left + plot.width + textWidth(last.toLocaleString("en-US")) / 2).toBeLessThanOrEqual(400);
  });
});
