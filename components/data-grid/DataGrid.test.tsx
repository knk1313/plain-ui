import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { DataGrid, type DataGridColumn, type DataGridRow } from "./index.js";

const columns: DataGridColumn[] = [
  { key: "item", label: "品目" },
  { key: "quantity", label: "数量", inputMode: "numeric", className: "text-right" },
  { key: "unit", label: "単位", readOnly: true },
];

const initialRows: DataGridRow[] = [
  { id: "a", item: "りんご", quantity: "3", unit: "個" },
  { id: "b", item: "みかん", quantity: "10", unit: "個" },
];

// 値を外の状態で持つ
function Order({ onChange }: { onChange?: (rowId: string, columnKey: string, value: string) => void }) {
  const [rows, setRows] = useState(initialRows);
  return (
    <>
      <button type="button">前のボタン</button>
      <DataGrid
        aria-label="注文"
        columns={columns}
        rows={rows}
        onChange={(rowId, columnKey, value) => {
          setRows(prev => prev.map(row => (row.id === rowId ? { ...row, [columnKey]: value } : row)));
          onChange?.(rowId, columnKey, value);
        }}
      />
      <button type="button">次のボタン</button>
    </>
  );
}

const grid = () => screen.getByRole("grid", { name: "注文" });
// 見出しの行（rows[0]）の次から、本体の行を数える
const cell = (row: number, col: number) => (grid() as HTMLTableElement).rows[row + 1]!.cells[col]!;
const key = (name: string, options: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement!, { key: name, ...options });
const focusCell = (el: HTMLElement) => act(() => el.focus());
const editor = () => within(grid()).getByRole("textbox") as HTMLInputElement;

describe("DataGrid", () => {
  it("role=grid の表に名前を付け、最初の列を行の見出しにする", () => {
    render(<Order />);
    expect(grid().tagName).toBe("TABLE");
    expect(screen.getAllByRole("columnheader").map(h => h.textContent)).toEqual(["品目", "数量", "単位"]);
    expect(screen.getAllByRole("rowheader").map(h => h.textContent)).toEqual(["りんご", "みかん"]);
  });

  it("Tabキーで止まるのは今のセルだけにする", () => {
    render(<Order />);
    const focusable = Array.from(grid().querySelectorAll("[tabindex='0']"));
    expect(focusable).toEqual([cell(0, 0)]);
  });

  it("矢印キーで隣のセルへ移り、端では止まる", () => {
    render(<Order />);
    focusCell(cell(0, 0));
    key("ArrowRight");
    expect(document.activeElement).toBe(cell(0, 1));
    key("ArrowDown");
    expect(document.activeElement).toBe(cell(1, 1));
    key("ArrowDown");
    expect(document.activeElement).toBe(cell(1, 1));
    key("ArrowLeft");
    key("ArrowLeft");
    expect(document.activeElement).toBe(cell(1, 0));
    key("ArrowUp");
    expect(document.activeElement).toBe(cell(0, 0));
    expect(cell(0, 0).tabIndex).toBe(0);
    expect(cell(1, 0).tabIndex).toBe(-1);
  });

  it("Alt+← は、ブラウザの「戻る」に任せる", () => {
    render(<Order />);
    focusCell(cell(0, 1));
    expect(fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(document.activeElement).toBe(cell(0, 1));
  });

  it("Home、End で行の端へ、Ctrl を押しながらなら表の端へ移る", () => {
    render(<Order />);
    focusCell(cell(0, 1));
    key("End");
    expect(document.activeElement).toBe(cell(0, 2));
    key("Home");
    expect(document.activeElement).toBe(cell(0, 0));
    key("End", { ctrlKey: true });
    expect(document.activeElement).toBe(cell(1, 2));
    key("Home", { ctrlKey: true });
    expect(document.activeElement).toBe(cell(0, 0));
  });

  it("Enter で編集を始め、Enter で確定して onChange で知らせ、セルへフォーカスを戻す", () => {
    const onChange = vi.fn();
    render(<Order onChange={onChange} />);
    focusCell(cell(0, 1));
    key("Enter");
    expect(document.activeElement).toBe(editor());
    expect(editor().value).toBe("3");
    expect(editor().inputMode).toBe("numeric");
    fireEvent.change(editor(), { target: { value: "5" } });
    // 確定するまでは知らせない
    expect(onChange).not.toHaveBeenCalled();
    key("Enter");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("a", "quantity", "5");
    expect(within(grid()).queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(cell(0, 1));
    expect(cell(0, 1).textContent).toBe("5");
  });

  it("F2 でも編集を始め、入力欄の名前は列の見出しと行の見出しにする", () => {
    render(<Order />);
    focusCell(cell(1, 1));
    key("F2");
    expect(screen.getByRole("textbox", { name: "数量 みかん" })).toBe(editor());
  });

  it("Esc で編集を取り消し、知らせずにセルへフォーカスを戻す", () => {
    const onChange = vi.fn();
    render(<Order onChange={onChange} />);
    focusCell(cell(0, 0));
    key("Enter");
    fireEvent.change(editor(), { target: { value: "なし" } });
    key("Escape");
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(cell(0, 0));
    expect(cell(0, 0).textContent).toBe("りんご");
  });

  it("値が変わっていなければ、確定しても知らせない", () => {
    const onChange = vi.fn();
    render(<Order onChange={onChange} />);
    focusCell(cell(0, 0));
    key("Enter");
    key("Enter");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("かな漢字の変換を確定する Enter と Esc では、編集を終えない", () => {
    const onChange = vi.fn();
    render(<Order onChange={onChange} />);
    focusCell(cell(0, 0));
    key("Enter");
    fireEvent.change(editor(), { target: { value: "ぶどう" } });
    key("Enter", { isComposing: true });
    key("Escape", { isComposing: true });
    // Safari は、変換を終えたキーの keydown を compositionend の後に、keyCode 229 で送る
    key("Enter", { keyCode: 229 });
    key("Escape", { keyCode: 229 });
    expect(document.activeElement).toBe(editor());
    expect(onChange).not.toHaveBeenCalled();
  });

  it("フォーカスが入力欄から外れたとき（Tab で表の外へ出たとき）は、確定する", () => {
    const onChange = vi.fn();
    render(<Order onChange={onChange} />);
    focusCell(cell(0, 0));
    key("Enter");
    fireEvent.change(editor(), { target: { value: "ぶどう" } });
    act(() => screen.getByRole("button", { name: "次のボタン" }).focus());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("a", "item", "ぶどう");
    expect(within(grid()).queryByRole("textbox")).toBeNull();
    // 編集を終えた後も、Tabキーで戻ると同じセルに止まる
    expect(cell(0, 0).tabIndex).toBe(0);
  });

  it("編集中に上に行が足されても、同じセルを直し続け、確定したらそのセルへフォーカスを戻す", () => {
    const onChange = vi.fn();
    const grid = (rows: DataGridRow[]) => <DataGrid aria-label="注文" columns={columns} rows={rows} onChange={onChange} />;
    const { rerender } = render(grid(initialRows));
    focusCell(cell(0, 1));
    key("Enter");
    fireEvent.change(editor(), { target: { value: "5" } });
    rerender(grid([{ id: "c", item: "ぶどう", quantity: "1", unit: "房" }, ...initialRows]));
    expect(document.activeElement).toBe(editor());
    expect(editor().closest("tr")).toBe(cell(1, 0).closest("tr"));
    key("Enter");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("a", "quantity", "5");
    expect(document.activeElement).toBe(cell(1, 1));
  });

  it("編集中は、セルを Tab キーの止まる位置から外す", () => {
    render(<Order />);
    focusCell(cell(0, 0));
    key("Enter");
    expect(grid().querySelectorAll("[tabindex='0']")).toHaveLength(0);
  });

  it("編集できない列は aria-readonly を付け、Enter でも編集を始めない", () => {
    render(<Order />);
    expect(cell(0, 2).getAttribute("aria-readonly")).toBe("true");
    focusCell(cell(0, 2));
    key("Enter");
    key("F2");
    fireEvent.doubleClick(cell(0, 2));
    expect(within(grid()).queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(cell(0, 2));
  });

  it("ダブルクリックで編集を始める", () => {
    render(<Order />);
    fireEvent.doubleClick(cell(1, 0));
    expect(document.activeElement).toBe(editor());
    expect(editor().value).toBe("みかん");
  });

  it("押したセルを今のセルにする", () => {
    render(<Order />);
    focusCell(cell(1, 2));
    expect(cell(1, 2).tabIndex).toBe(0);
    expect(cell(0, 0).tabIndex).toBe(-1);
  });

  it("行がなくても落ちない", () => {
    render(<DataGrid aria-label="空" columns={columns} rows={[]} onChange={() => {}} />);
    expect(screen.getByRole("grid", { name: "空" })).toBeTruthy();
  });
});
