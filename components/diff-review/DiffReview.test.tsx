import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { DiffReview, type DiffDecision, type DiffReviewProps } from "./DiffReview.js";
import { sampleFiles } from "./sample.js";

function Review(props: Partial<DiffReviewProps> & { onDecided?: (d: Record<string, DiffDecision>) => void }) {
  const { onDecided, ...rest } = props;
  const [decisions, setDecisions] = useState<Record<string, DiffDecision>>({});
  onDecided?.(decisions);
  return (
    <DiffReview
      files={sampleFiles}
      decisions={decisions}
      onDecide={(ids, decision) =>
        setDecisions(prev => {
          const next = { ...prev };
          for (const id of ids) {
            if (decision) next[id] = decision;
            else delete next[id];
          }
          return next;
        })
      }
      {...rest}
    />
  );
}

const hunk = (name: RegExp) => screen.getByRole("region", { name });

describe("DiffReview", () => {
  it("ファイルごとに見出しを出し、追加と削除の行数を数える", () => {
    render(<Review />);
    expect(screen.getByRole("heading", { level: 3, name: /返金のルールを直す/ }).textContent).toContain("+4");
    expect(screen.getByRole("heading", { level: 3, name: /返金のルールを直す/ }).textContent).toContain("−1");
  });

  it("追加と削除の行は、色だけでなく文字でも伝える", () => {
    render(<Review />);
    expect(screen.getAllByText("追加：").length).toBeGreaterThan(0);
    expect(screen.getAllByText("削除：").length).toBeGreaterThan(0);
  });

  it("塊を承認すると、承認済みになり、件数が変わる", () => {
    render(<Review />);
    expect(screen.getByRole("status").textContent).toContain("3件中3件が未確認");
    fireEvent.click(within(hunk(/LIMITS/)).getByRole("button", { name: /承認/ }));
    expect(within(hunk(/LIMITS/)).getByText("承認済み")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("3件中2件が未確認");
  });

  it("却下した塊を、取り消すと未確認に戻る", () => {
    render(<Review />);
    fireEvent.click(within(hunk(/LIMITS/)).getByRole("button", { name: /却下/ }));
    expect(within(hunk(/LIMITS/)).getByText("却下済み")).toBeTruthy();
    fireEvent.click(within(hunk(/LIMITS/)).getByRole("button", { name: "取り消す" }));
    expect(within(hunk(/LIMITS/)).getByRole("button", { name: /承認/ })).toBeTruthy();
  });

  it("塊にフォーカスして A で承認、R で却下する", () => {
    render(<Review />);
    fireEvent.keyDown(hunk(/LIMITS/), { key: "a" });
    fireEvent.keyDown(hunk(/refund\(order\)/), { key: "r" });
    expect(within(hunk(/LIMITS/)).getByText("承認済み")).toBeTruthy();
    expect(within(hunk(/refund\(order\)/)).getByText("却下済み")).toBeTruthy();
  });

  it("塊のボタンで判断を変えても、フォーカスを失わず、替わった別のボタンにも残さず、塊へ移す", () => {
    render(<Review />);
    for (const name of [/承認/, /取り消す/, /却下/, /取り消す/]) {
      const button = within(hunk(/LIMITS/)).getByRole("button", { name });
      button.focus();
      fireEvent.click(button);
      expect(document.activeElement).toBe(hunk(/LIMITS/));
    }
  });

  it("変換中と、中のボタンからのキーでは判断しない", () => {
    render(<Review />);
    fireEvent.keyDown(hunk(/LIMITS/), { key: "a", isComposing: true });
    fireEvent.keyDown(within(hunk(/LIMITS/)).getByRole("button", { name: /却下/ }), { key: "a" });
    expect(screen.getByRole("status").textContent).toContain("3件が未確認");
  });

  it("「すべて承認」は、未確認の塊だけを承認し、判断済みの塊は変えない", () => {
    let seen: Record<string, DiffDecision> = {};
    render(<Review onDecided={d => (seen = d)} />);
    fireEvent.click(within(hunk(/LIMITS/)).getByRole("button", { name: /却下/ }));
    fireEvent.click(screen.getByRole("button", { name: "すべて承認" }));
    expect(seen).toEqual({ "refunds-limits": "rejected", "refunds-refund": "accepted", "approval-needs": "accepted" });
    expect(screen.getByRole("button", { name: "すべて承認" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("ファイルの見出しで、たたんだり開いたりする", () => {
    render(<Review />);
    const toggle = screen.getByRole("button", { name: /返金のルールを直す/ });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.textContent).toContain("2件が未確認");
  });

  it("表示を左右に切り替えられる", () => {
    render(<Review />);
    fireEvent.click(screen.getByRole("radio", { name: "左右" }));
    expect(document.querySelector(".grid-cols-2")).not.toBeNull();
  });

  it("左右の表示では、組になる行がない側に1行ぶんの空きを置き、同じ行を同じ高さに並べる", () => {
    render(<Review defaultView="split" />);
    const refund = hunk(/refund\(order\)/);
    const rows = (name: string) => Array.from(within(refund).getByRole("group", { name }).firstElementChild!.children);
    const left = rows("変更前のコード");
    const right = rows("変更後のコード");
    // 1行を消して3行を足した塊なので、左に2行の空きが入る
    expect(left).toHaveLength(right.length);
    const blanks = left.filter(row => row.hasAttribute("data-diff-blank"));
    expect(blanks).toHaveLength(2);
    // jsdom では高さを測れないので、空きの行が1行ぶんの高さ（h-lh）を、コードの行と同じ文字の大きさと行の高さで持つことを確かめる
    for (const blank of blanks) {
      expect(blank.classList.contains("h-lh")).toBe(true);
      for (const name of ["font-mono", "text-sm", "leading-relaxed"]) {
        expect(blank.classList.contains(name)).toBe(true);
        expect(right[0]!.classList.contains(name)).toBe(true);
      }
    }
    expect(left.at(-1)!.textContent).toContain("return review(order)");
    expect(right.at(-1)!.textContent).toContain("return review(order)");
  });

  it("差分がないときは、文だけを出す", () => {
    render(<Review files={[]} />);
    expect(screen.getByText("変更はありません。")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
