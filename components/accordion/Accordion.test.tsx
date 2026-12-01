import { fireEvent, render, screen } from "@testing-library/react";
import { Accordion, AccordionItem } from "./Accordion.js";

function summaryOf(label: string) {
  return screen.getByText(label).closest("summary")!;
}

function detailsOf(label: string) {
  return summaryOf(label).closest("details")!;
}

describe("Accordion", () => {
  it("details と summary で描き、名前を summary に入れる", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
      </Accordion>,
    );
    const summary = summaryOf("通知");
    expect(summary.parentElement!.tagName).toBe("DETAILS");
    expect(summary.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
  });

  it("開閉の印のアイコンは読み上げから外し、動きを減らす設定では止める", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
      </Accordion>,
    );
    const icon = summaryOf("通知").querySelector("svg")!;
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.getAttribute("class")).toContain("group-open:rotate-180");
    expect(icon.getAttribute("class")).toContain("motion-reduce:transition-none");
  });

  it("開閉の行の押せる範囲を44px以上にする", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
      </Accordion>,
    );
    expect(summaryOf("通知").className).toContain("min-h-11");
  });

  it("名前が折り返しても、アイコンを1行目の高さの枠に入れて、名前の1行目に揃える", () => {
    render(
      <Accordion>
        <AccordionItem label="ゴミ箱に移動したドキュメントは、何日後に完全に削除されますか">中身</AccordionItem>
      </Accordion>,
    );
    const iconBox = summaryOf("ゴミ箱に移動したドキュメントは、何日後に完全に削除されますか").querySelector("svg")!.parentElement!;
    expect(iconBox.className).toContain("h-lh");
    expect(iconBox.parentElement!.className).toContain("items-start");
  });

  it("defaultOpen の項目だけを最初に開く", () => {
    render(
      <Accordion>
        <AccordionItem label="通知" defaultOpen>中身</AccordionItem>
        <AccordionItem label="書き出し">中身</AccordionItem>
      </Accordion>,
    );
    expect(detailsOf("通知").open).toBe(true);
    expect(detailsOf("書き出し").open).toBe(false);
  });

  it("開いた後に描き直しても、利用者の開閉を戻さない", () => {
    const { rerender } = render(
      <Accordion>
        <AccordionItem label="通知" defaultOpen>中身</AccordionItem>
      </Accordion>,
    );
    detailsOf("通知").open = false;
    rerender(
      <Accordion>
        <AccordionItem label="通知" defaultOpen>中身</AccordionItem>
      </Accordion>,
    );
    expect(detailsOf("通知").open).toBe(false);
  });

  it("summary を押すと開閉する", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
      </Accordion>,
    );
    fireEvent.click(summaryOf("通知"));
    expect(detailsOf("通知").open).toBe(true);
  });

  it("省いたときは name を付けず、いくつでも同時に開ける", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
        <AccordionItem label="書き出し">中身</AccordionItem>
      </Accordion>,
    );
    expect(detailsOf("通知").hasAttribute("name")).toBe(false);
    expect(detailsOf("書き出し").hasAttribute("name")).toBe(false);
  });

  it("exclusive では、同じグループに同じ name を付け、ほかのグループとは分ける", () => {
    render(
      <>
        <Accordion exclusive>
          <AccordionItem label="通知">中身</AccordionItem>
          <AccordionItem label="書き出し">中身</AccordionItem>
        </Accordion>
        <Accordion exclusive>
          <AccordionItem label="保存期間">中身</AccordionItem>
        </Accordion>
      </>,
    );
    const name = detailsOf("通知").getAttribute("name");
    expect(name).toBeTruthy();
    expect(detailsOf("書き出し").getAttribute("name")).toBe(name);
    expect(detailsOf("保存期間").getAttribute("name")).not.toBe(name);
  });

  it("項目が0個でも、落ちずに空の枠だけを描く", () => {
    const { container } = render(<Accordion>{null}</Accordion>);
    expect(container.querySelectorAll("details")).toHaveLength(0);
    expect(container.firstElementChild).not.toBeNull();
  });

  it("summary を押すたびに、開閉を切り替える", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">中身</AccordionItem>
      </Accordion>,
    );
    fireEvent.click(summaryOf("通知"));
    expect(detailsOf("通知").open).toBe(true);
    fireEvent.click(summaryOf("通知"));
    expect(detailsOf("通知").open).toBe(false);
  });

  it("閉じている間も、中身を DOM に残す（ページ内の検索で開けるため）", () => {
    render(
      <Accordion>
        <AccordionItem label="通知">通知の中身</AccordionItem>
      </Accordion>,
    );
    expect(detailsOf("通知").open).toBe(false);
    expect(screen.getByText("通知の中身")).toBeTruthy();
  });

  it("exclusive でないときは、複数の defaultOpen の項目を同時に開く", () => {
    render(
      <Accordion>
        <AccordionItem label="通知" defaultOpen>中身</AccordionItem>
        <AccordionItem label="書き出し" defaultOpen>中身</AccordionItem>
      </Accordion>,
    );
    expect(detailsOf("通知").open).toBe(true);
    expect(detailsOf("書き出し").open).toBe(true);
  });

  it("ひどく長い名前でも、名前をそのまま summary に入れる", () => {
    const long = "ゴミ箱に移動したドキュメントは、何日後に完全に削除されますか".repeat(10);
    render(
      <Accordion>
        <AccordionItem label={long}>中身</AccordionItem>
      </Accordion>,
    );
    expect(summaryOf(long).textContent).toBe(long);
  });
});
