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

  it("Alt+← のような修飾キーつきの矢印キーは、ブラウザの「戻る」に任せる", () => {
    render(<TreeView aria-label="フォルダ" items={items} defaultExpanded={["projects"]} />);
    item("プロジェクト").focus();
    expect(fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(item("プロジェクト").getAttribute("aria-expanded")).toBe("true");
  });

  it("選択がないときは、最初の項目だけを Tab で止まる項目にし、矢印キーで移った項目へ移す", () => {
    render(<TreeView aria-label="フォルダ" items={items} />);
    const tabStops = () => screen.getAllByRole("treeitem").filter(el => el.tabIndex === 0);
    expect(tabStops()).toEqual([item("プロジェクト")]);
    item("プロジェクト").focus();
    press("ArrowDown");
    expect(tabStops()).toEqual([item("はじめに")]);
  });

  it("子のない項目では → で何もせず、端の項目では ↓、↑ で外へ出ない", () => {
    render(<TreeView aria-label="フォルダ" items={items} />);
    item("はじめに").focus();
    press("ArrowRight");
    expect(focused()).toBe("はじめに");
    expect(item("はじめに").hasAttribute("aria-expanded")).toBe(false);
    press("ArrowDown");
    expect(focused()).toBe("はじめに");
    press("Home");
    press("ArrowUp");
    expect(focused()).toBe("プロジェクト");
  });

  it("閉じた項目の子は描かず、開くと group の中に、1つ深い階層で描く", () => {
    render(<TreeView aria-label="フォルダ" items={items} />);
    expect(screen.queryByRole("treeitem", { name: /^採用/ })).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    item("プロジェクト").focus();
    press("ArrowRight");
    const group = screen.getByRole("group");
    expect(group.contains(item("採用"))).toBe(true);
    expect(item("採用").getAttribute("aria-level")).toBe("2");
  });

  it("選択中の項目をもう一度選んでも、onChange を呼ばない", () => {
    const onChange = vi.fn();
    render(<TreeView aria-label="フォルダ" items={items} defaultValue="readme" onChange={onChange} />);
    item("はじめに").focus();
    press("Enter");
    press(" ");
    fireEvent.click(screen.getByText("はじめに"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("開閉の印は読み上げから外し、押せる要素にしない", () => {
    render(<TreeView aria-label="フォルダ" items={items} />);
    const toggle = item("プロジェクト").querySelector("[data-tree-toggle]")!;
    expect(toggle.getAttribute("aria-hidden")).toBe("true");
    expect(item("プロジェクト").querySelector("button, a, [tabindex='0']:not([role='treeitem'])")).toBeNull();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("項目が0件でも、名前の付いた tree を描く", () => {
    render(<TreeView aria-label="フォルダ" items={[]} />);
    expect(screen.getByRole("tree", { name: "フォルダ" })).toBeTruthy();
    expect(screen.queryAllByRole("treeitem")).toHaveLength(0);
  });
});
