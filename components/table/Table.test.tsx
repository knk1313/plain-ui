import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { SortableHeader, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./index.js";

describe("Table", () => {
  it("見出しの行を muted の面にし、行を線で区切る", () => {
    render(
      <Table>
        <TableHead><TableRow><TableHeaderCell>タイトル</TableHeaderCell></TableRow></TableHead>
        <TableBody><TableRow><TableCell>週次の定例の議事録</TableCell></TableRow></TableBody>
      </Table>,
    );
    expect(screen.getByRole("columnheader").closest("thead")!.className).toContain("bg-muted");
    expect(screen.getByText("週次の定例の議事録").closest("tr")!.className).toContain("border-b");
  });

  it("見出しのセルは既定で左揃えにし、揃えを渡したときは text-left を付けない", () => {
    render(
      <table><thead><tr>
        <TableHeaderCell>タイトル</TableHeaderCell>
        <TableHeaderCell className="text-center">状態</TableHeaderCell>
        <SortableHeader direction="none" onSort={() => {}} className="text-right">件数</SortableHeader>
      </tr></thead></table>,
    );
    const [title, status, count] = screen.getAllByRole("columnheader").map(th => th.className.split(" "));
    expect(title).toContain("text-left");
    expect(status).toContain("text-center");
    expect(status).not.toContain("text-left");
    expect(count).toContain("text-right");
    expect(count).not.toContain("text-left");
  });
});

describe("SortableHeader", () => {
  it("並べ替えの向きを aria-sort で示し、押すと onSort を呼ぶ", () => {
    const onSort = vi.fn();
    render(
      <table><thead><tr><SortableHeader direction="descending" onSort={onSort}>更新日</SortableHeader></tr></thead></table>,
    );
    expect(screen.getByRole("columnheader").getAttribute("aria-sort")).toBe("descending");
    fireEvent.click(screen.getByRole("button", { name: "更新日" }));
    expect(onSort).toHaveBeenCalledOnce();
  });

  it("見出しのボタンに、文字色のクラスを1つだけ付ける", () => {
    render(
      <table><thead><tr><SortableHeader direction="none" onSort={() => {}}>更新日</SortableHeader></tr></thead></table>,
    );
    const classes = screen.getByRole("button", { name: "更新日" }).className.split(" ");
    // text-sm のような文字の大きさと、text-left のような揃えを除いた text-* を、文字色として数える
    const colors = classes.filter(c => c.startsWith("text-") && !/^text-(xs|sm|base|lg|[2-9]?xl|left|center|right|trim)$/.test(c));
    expect(colors).toEqual(["text-muted-foreground"]);
  });

  it("どの部品も ref でそれぞれの要素を受け取れる", () => {
    const table = createRef<HTMLTableElement>();
    const head = createRef<HTMLTableSectionElement>();
    const body = createRef<HTMLTableSectionElement>();
    const row = createRef<HTMLTableRowElement>();
    const header = createRef<HTMLTableCellElement>();
    const cell = createRef<HTMLTableCellElement>();
    render(
      <Table ref={table}>
        <TableHead ref={head}><TableRow><TableHeaderCell ref={header}>タイトル</TableHeaderCell></TableRow></TableHead>
        <TableBody ref={body}><TableRow ref={row}><TableCell ref={cell}>議事録</TableCell></TableRow></TableBody>
      </Table>,
    );
    expect(table.current?.tagName).toBe("TABLE");
    expect(head.current?.tagName).toBe("THEAD");
    expect(body.current?.tagName).toBe("TBODY");
    expect(row.current?.tagName).toBe("TR");
    expect(header.current?.tagName).toBe("TH");
    expect(cell.current?.tagName).toBe("TD");
  });
});
