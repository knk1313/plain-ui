import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Tab, TabList, TabPanel, Tabs } from "./index.js";

// URLのクエリの代わりに、選択を外の状態で持つ
function DocumentTabs({ initial = "content", onChange }: { initial?: string; onChange?: (value: string) => void }) {
  const [tab, setTab] = useState(initial);
  return (
    <Tabs
      value={tab}
      onChange={value => {
        setTab(value);
        onChange?.(value);
      }}
    >
      <TabList aria-label="ドキュメント">
        <Tab value="content">内容</Tab>
        <Tab value="comments">コメント</Tab>
        <Tab value="history">履歴</Tab>
      </TabList>
      <TabPanel value="content">本文</TabPanel>
      <TabPanel value="comments">コメントの一覧</TabPanel>
      <TabPanel value="history">変更の一覧</TabPanel>
    </Tabs>
  );
}

const tab = (name: string) => screen.getByRole("tab", { name });
const selected = () => screen.getAllByRole("tab").filter(t => t.getAttribute("aria-selected") === "true").map(t => t.textContent);

// jsdom はTabキーでフォーカスを動かさないので、Tabキーで止まる要素を、文書の順に並べて確かめる
const tabbables = () =>
  Array.from(document.body.querySelectorAll<HTMLElement>("button, [tabindex]")).filter(el => el.tabIndex >= 0 && !el.closest("[hidden]"));

describe("Tabs", () => {
  it("tablist、tab、tabpanel の役割を付け、タブとパネルを aria-controls と aria-labelledby で結ぶ", () => {
    render(<DocumentTabs />);
    expect(screen.getByRole("tablist", { name: "ドキュメント" })).toBeTruthy();
    const panel = screen.getByRole("tabpanel");
    expect(tab("内容").getAttribute("aria-controls")).toBe(panel.id);
    expect(panel.getAttribute("aria-labelledby")).toBe(tab("内容").id);
    expect(screen.getByRole("tabpanel", { name: "内容" }).textContent).toBe("本文");
    // 選ばれていないタブの aria-controls の先も、要素として残す
    expect(document.getElementById(tab("履歴").getAttribute("aria-controls")!)?.hidden).toBe(true);
  });

  it("押したタブを選び、aria-selected とパネルを切り替える", () => {
    const onChange = vi.fn();
    render(<DocumentTabs onChange={onChange} />);
    expect(selected()).toEqual(["内容"]);
    fireEvent.click(tab("履歴"));
    expect(onChange).toHaveBeenCalledWith("history");
    expect(selected()).toEqual(["履歴"]);
    expect(screen.getByRole("tabpanel").textContent).toBe("変更の一覧");
    expect(screen.queryByText("本文")).toBeNull();
  });

  it("選択中のタブを押し直しても、onChange を呼ばない", () => {
    const onChange = vi.fn();
    render(<DocumentTabs onChange={onChange} />);
    fireEvent.click(tab("内容"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("左右の矢印キーで隣のタブへ移り、移ったタブをすぐ選ぶ", () => {
    render(<DocumentTabs />);
    tab("内容").focus();
    fireEvent.keyDown(tab("内容"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("コメント"));
    expect(selected()).toEqual(["コメント"]);
    fireEvent.keyDown(tab("コメント"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tab("内容"));
    expect(selected()).toEqual(["内容"]);
  });

  it("端では反対の端へ回る", () => {
    render(<DocumentTabs />);
    fireEvent.keyDown(tab("内容"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tab("履歴"));
    expect(selected()).toEqual(["履歴"]);
    fireEvent.keyDown(tab("履歴"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("内容"));
    expect(selected()).toEqual(["内容"]);
  });

  it("Home で最初のタブへ、End で最後のタブへ移る", () => {
    render(<DocumentTabs initial="comments" />);
    fireEvent.keyDown(tab("コメント"), { key: "End" });
    expect(document.activeElement).toBe(tab("履歴"));
    expect(selected()).toEqual(["履歴"]);
    fireEvent.keyDown(tab("履歴"), { key: "Home" });
    expect(document.activeElement).toBe(tab("内容"));
    expect(selected()).toEqual(["内容"]);
  });

  it("上下の矢印キーでは移らない", () => {
    const onChange = vi.fn();
    render(<DocumentTabs onChange={onChange} />);
    fireEvent.keyDown(tab("内容"), { key: "ArrowDown" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("Tabキーで止まるのは選択中のタブだけで、次はパネルへ移る", () => {
    render(<DocumentTabs initial="comments" />);
    expect(tab("内容").tabIndex).toBe(-1);
    expect(tab("コメント").tabIndex).toBe(0);
    expect(tab("履歴").tabIndex).toBe(-1);
    expect(tabbables()).toEqual([tab("コメント"), screen.getByRole("tabpanel")]);
  });

  it("選択で文字の太さを変えない", () => {
    render(<DocumentTabs />);
    const weights = screen.getAllByRole("tab").map(t => t.className.split(" ").filter(c => c.startsWith("font-")));
    expect(weights).toEqual([["font-medium"], ["font-medium"], ["font-medium"]]);
  });
});

describe("TabList", () => {
  it("value に当たるタブがないときは、開発時に1回だけ知らせる", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(
      <Tabs value="unknown" onChange={() => {}}>
        <TabList aria-label="ドキュメント"><Tab value="content">内容</Tab></TabList>
      </Tabs>,
    );
    rerender(
      <Tabs value="unknown" onChange={() => {}}>
        <TabList aria-label="ドキュメント"><Tab value="content">内容</Tab></TabList>
      </Tabs>,
    );
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
