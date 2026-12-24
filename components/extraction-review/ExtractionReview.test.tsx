import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ExtractionReview, type ExtractionDecision } from "./ExtractionReview.js";

const items = [
  { id: "a", label: "請求日", value: "2026-11-30", confidence: 0.95, source: <p>根拠A</p> },
  { id: "b", label: "合計", value: "¥1,000", confidence: 0.5 },
];

function Review({ initial = {} as Record<string, ExtractionDecision> }) {
  const [decisions, setDecisions] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  return (
    <ExtractionReview
      items={items}
      decisions={decisions}
      onDecide={(id, d) =>
        setDecisions(prev => {
          const next = { ...prev };
          if (d) next[id] = d;
          else delete next[id];
          return next;
        })
      }
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );
}

const row = (name: RegExp) => screen.getByRole("button", { name });

describe("ExtractionReview", () => {
  it("未確認の件数を出し、信頼度が低い項目に「要確認」を付ける", () => {
    render(<Review />);
    expect(screen.getByRole("status").textContent).toContain("2項目中2件が未確認");
    expect(row(/合計/).textContent).toContain("要確認");
    expect(row(/合計/).textContent).not.toContain("未確認");
    expect(row(/請求日/).textContent).not.toContain("要確認");
    expect(row(/請求日/).textContent).toContain("95%");
  });

  it("項目を押すと根拠が開き、aria-expanded が変わる", () => {
    render(<Review />);
    expect(row(/請求日/).getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(row(/請求日/));
    expect(row(/請求日/).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("根拠A").closest("[hidden]")).toBeNull();
  });

  it("承認すると「承認済み」になり、取り消すと未確認に戻る", () => {
    render(<Review />);
    fireEvent.click(row(/請求日/));
    fireEvent.click(screen.getByRole("button", { name: "承認" }));
    expect(row(/請求日/).textContent).toContain("承認済み");
    expect(screen.getByRole("status").textContent).toContain("1件が未確認");
    fireEvent.click(screen.getByRole("button", { name: "取り消す" }));
    expect(row(/請求日/).textContent).toContain("未確認");
  });

  it("「要修正」にすると、件数に出る", () => {
    render(<Review />);
    fireEvent.click(row(/合計/));
    fireEvent.click(screen.getByRole("button", { name: "要修正" }));
    expect(screen.getByRole("status").textContent).toContain("要修正1件");
  });

  it("値を直して保存すると、直した値を出して「修正して承認」にする。空の値は保存しない", () => {
    render(<Review />);
    fireEvent.click(row(/合計/));
    fireEvent.click(screen.getByRole("button", { name: "値を直す" }));
    const input = screen.getByRole("textbox", { name: "合計の値" });
    fireEvent.change(input, { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(screen.getByRole("textbox", { name: "合計の値" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("値を入力してください。");
    fireEvent.change(input, { target: { value: "¥1,200" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    expect(row(/合計/).textContent).toContain("¥1,200");
    expect(row(/合計/).textContent).toContain("修正して承認");
  });

  it("押したボタンが消えても、フォーカスを項目の行か、直す入力欄へ移す", () => {
    render(<Review />);
    fireEvent.click(row(/請求日/));
    const press = (name: string) => {
      const button = screen.getAllByRole("button", { name })[0]!;
      button.focus();
      fireEvent.click(button);
    };
    for (const name of ["承認", "取り消す", "要修正", "取り消す"]) {
      press(name);
      expect(document.activeElement).toBe(row(/請求日/));
    }
    press("値を直す");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "請求日の値" }));
    press("やめる");
    expect(document.activeElement).toBe(row(/請求日/));
    press("値を直す");
    press("保存");
    expect(document.activeElement).toBe(row(/請求日/));
  });

  it("項目がないときは文だけを出す", () => {
    render(<ExtractionReview items={[]} decisions={{}} onDecide={() => {}} onSelect={() => {}} />);
    expect(screen.getByText("抽出した項目はありません。")).toBeTruthy();
  });
});
