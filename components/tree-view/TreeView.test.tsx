import { fireEvent, render, screen } from "@testing-library/react";
import { TreeView, type TreeViewItem } from "./index.js";

const items: TreeViewItem[] = [
  {
    id: "projects",
    label: "プロジェクト",
    children: [
      { id: "renewal", label: "リニューアル", children: [{ id: "brief", label: "企画書" }] },
      { id: "recruiting", label: "採用" },
    ],
  },
  { id: "readme", label: "はじめに" },
];

const item = (name: string) => screen.getByRole("treeitem", { name: new RegExp(`^${name}`) });
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const focused = () => document.activeElement?.querySelector("span:last-child")?.textContent;

describe("TreeView", () => {
  afterEach(() => vi.restoreAllMocks());

  it("tree、treeitem、group の役割と、階層、位置、開閉、選択の属性を付ける", () => {
    render(<TreeView aria-label="フォルダ" items={items} defaultExpanded={["projects"]} defaultValue="recruiting" />);
    expect(screen.getByRole("tree", { name: "フォルダ" })).toBeTruthy();
    const projects = item("プロジェクト");
    expect(projects.getAttribute("aria-expanded")).toBe("true");
    expect(projects.getAttribute("aria-level")).toBe("1");
    expect(screen.getAllByRole("group")).toHaveLength(1);
    const recruiting = item("採用");
    expect(recruiting.getAttribute("aria-level")).toBe("2");
    expect(recruiting.getAttribute("aria-posinset")).toBe("2");
    expect(recruiting.getAttribute("aria-setsize")).toBe("2");
    expect(recruiting.getAttribute("aria-selected")).toBe("true");
    expect(recruiting.hasAttribute("aria-expanded")).toBe(false);
    expect(item("リニューアル").getAttribute("aria-expanded")).toBe("false");
    // Tab キーで止まるのは、選択中の項目だけ
    expect(screen.getAllByRole("treeitem").filter(el => el.tabIndex === 0)).toEqual([recruiting]);
  });

  it("APG の Tree View の矢印キーで、移る・開く・閉じる・親へ戻る", () => {
    render(<TreeView aria-label="フォルダ" items={items} />);
    item("プロジェクト").focus();
    press("ArrowRight");
    expect(item("プロジェクト").getAttribute("aria-expanded")).toBe("true");
    press("ArrowRight");
    expect(focused()).toBe("リニューアル");
    press("ArrowRight");
    press("ArrowRight");
    expect(focused()).toBe("企画書");
    press("ArrowLeft");
    expect(focused()).toBe("リニューアル");
    press("ArrowLeft");
    expect(item("リニューアル").getAttribute("aria-expanded")).toBe("false");
    press("ArrowDown");
    expect(focused()).toBe("採用");
    press("ArrowUp");
    press("ArrowUp");
    expect(focused()).toBe("プロジェクト");
    press("End");
    expect(focused()).toBe("はじめに");
    press("Home");
    expect(focused()).toBe("プロジェクト");
    press("ArrowLeft");
    expect(item("プロジェクト").getAttribute("aria-expanded")).toBe("false");
    // 閉じた子は、矢印キーで移る先に入らない
    press("ArrowDown");
    expect(focused()).toBe("はじめに");
  });

  it("Enter と Space と、行を押して1つを選ぶ。開閉の印を押すと、選ばずに開閉する", () => {
    const onChange = vi.fn();
    render(<TreeView aria-label="フォルダ" items={items} onChange={onChange} />);
    item("はじめに").focus();
    press("Enter");
    expect(onChange).toHaveBeenLastCalledWith("readme");
    expect(item("はじめに").getAttribute("aria-selected")).toBe("true");
    item("プロジェクト").focus();
    press(" ");
    expect(onChange).toHaveBeenLastCalledWith("projects");
    expect(item("はじめに").getAttribute("aria-selected")).toBe("false");

    fireEvent.click(item("プロジェクト").querySelector("[data-tree-toggle]")!);
    expect(item("プロジェクト").getAttribute("aria-expanded")).toBe("true");
    expect(onChange).toHaveBeenCalledTimes(2);
    // 子の行を押したときは、親の項目では受けない
    fireEvent.click(screen.getByText("採用"));
    expect(onChange).toHaveBeenLastCalledWith("recruiting");
    expect(item("プロジェクト").getAttribute("aria-selected")).toBe("false");
  });

  it("value を渡すと、選択を使う側で持つ", () => {
    const onChange = vi.fn();
    render(<TreeView aria-label="フォルダ" items={items} value="readme" onChange={onChange} />);
    fireEvent.click(screen.getByText("プロジェクト"));
    expect(onChange).toHaveBeenCalledWith("projects");
    expect(item("はじめに").getAttribute("aria-selected")).toBe("true");
  });

  it("名前がないと、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<TreeView items={items} />);
    rerender(<TreeView items={items} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
