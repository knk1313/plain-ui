import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { installPopoverPolyfill } from "../../test/popover.js";
import { fitTabs } from "./fitTabs.js";
import { Tab, TabList, TabPanel, Tabs } from "./index.js";

installPopoverPolyfill();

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

// jsdom はTabキーでフォーカスを動かさないので、Tabキーで止まる要素を、文書の順に並べて確かめる。
// inert の中（入りきるときに幅を測るためだけに置く「その他のタブ」のボタン）は、ブラウザではTabキーで止まらない
const tabbables = () =>
  Array.from(document.body.querySelectorAll<HTMLElement>("button, [tabindex]")).filter(
    el => el.tabIndex >= 0 && !el.closest("[hidden]") && !el.closest("[inert]"),
  );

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

  it("Alt+← のような修飾キーつきの矢印キーは、ブラウザの「戻る」に任せる", () => {
    const onChange = vi.fn();
    render(<DocumentTabs onChange={onChange} />);
    tab("内容").focus();
    for (const modifier of [{ altKey: true }, { metaKey: true }, { ctrlKey: true }]) {
      // fireEvent は、preventDefault されなければ true を返す
      expect(fireEvent.keyDown(tab("内容"), { key: "ArrowLeft", ...modifier })).toBe(true);
    }
    expect(onChange).not.toHaveBeenCalled();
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

describe("fitTabs", () => {
  // 幅100のタブが6つ、「その他のタブ」のボタンが80
  const tabs = [100, 100, 100, 100, 100, 100];

  it("すべて入りきるときは、何もまとめない", () => {
    expect(fitTabs({ available: 600, tabs, more: 80, selected: 0 })).toEqual([]);
  });

  it("小数のpxの丸めで出る差は、入りきるものとして扱う", () => {
    expect(fitTabs({ available: 599.6, tabs, more: 80, selected: 0 })).toEqual([]);
  });

  it("「その他のタブ」のボタンの幅を残して、先頭から入るだけ並べ、残りをまとめる", () => {
    // 350 - 80 = 270 に、2つ入る
    expect(fitTabs({ available: 350, tabs, more: 80, selected: 0 })).toEqual([2, 3, 4, 5]);
  });

  it("選択中のタブが入りきらない位置にあるときは、見えている末尾のタブと入れ替えて出す", () => {
    expect(fitTabs({ available: 350, tabs, more: 80, selected: 4 })).toEqual([1, 2, 3, 5]);
  });

  it("選択中のタブが長いときは、入るまで末尾のタブを外す", () => {
    expect(fitTabs({ available: 450, tabs: [100, 100, 100, 100, 250], more: 80, selected: 4 })).toEqual([1, 2, 3]);
  });

  it("選択中のタブだけでも入りきらないときは、選択中のタブだけを出す", () => {
    expect(fitTabs({ available: 150, tabs, more: 80, selected: 3 })).toEqual([0, 1, 2, 4, 5]);
  });

  it("まとめるタブが1つになるときは、もう1つまとめる（操作が1つのメニューは作らない）", () => {
    // 580 - 80 = 500 に5つ入り、残りは1つ
    expect(fitTabs({ available: 580, tabs, more: 80, selected: 0 })).toEqual([4, 5]);
  });

  it("もう1つまとめられるタブがないときは、メニューを作らない", () => {
    expect(fitTabs({ available: 150, tabs: [100, 100], more: 80, selected: 1 })).toEqual([]);
  });

  it("value がどのタブにも当たらないときも、先頭から並べる", () => {
    expect(fitTabs({ available: 350, tabs, more: 80, selected: -1 })).toEqual([2, 3, 4, 5]);
  });
});

describe("TabList の入りきらないタブ", () => {
  // jsdom では幅を測れないので、要素の幅を差し替える。並びの外側の幅は available、タブは1つ100、「その他のタブ」のボタンは80
  function stubWidths(available: number) {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const width = this.querySelector(':scope > [role="tablist"]')
        ? available
        : this.querySelector(':scope > [aria-haspopup="menu"]')
          ? 80
          : this.parentElement?.hasAttribute("inert") && this.parentElement.getAttribute("aria-hidden") === "true"
            ? 100
            : 0;
      return { width, height: 44, top: 0, left: 0, right: width, bottom: 44, x: 0, y: 0, toJSON: () => ({}) } as DOMRect;
    });
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function ManyTabs({ initial = "a", onChange }: { initial?: string; onChange?: (value: string) => void }) {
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
          {["a", "b", "c", "d", "e", "f"].map(value => (
            <Tab key={value} value={value}>
              {`タブ${value}`}
            </Tab>
          ))}
        </TabList>
        {["a", "b", "c", "d", "e", "f"].map(value => (
          <TabPanel key={value} value={value}>{`パネル${value}`}</TabPanel>
        ))}
      </Tabs>
    );
  }

  const more = () => screen.getByRole("button", { name: "その他のタブ" });
  const visibleTabs = () => screen.getAllByRole("tab").map(t => t.textContent);
  const menuItems = () => screen.getAllByRole("menuitem", { hidden: true }).map(item => item.textContent);

  it("すべて入りきるときは、「その他のタブ」のボタンを出さない", () => {
    stubWidths(600);
    render(<ManyTabs />);
    expect(visibleTabs()).toHaveLength(6);
    expect(screen.queryByRole("button", { name: "その他のタブ" })).toBeNull();
    expect(screen.queryAllByRole("menuitem", { hidden: true })).toHaveLength(0);
  });

  it("入りきらないタブを並びから外し、末尾の「その他のタブ」のメニューに同じ名前の項目として並べる", () => {
    stubWidths(350);
    render(<ManyTabs />);
    expect(visibleTabs()).toEqual(["タブa", "タブb"]);
    expect(menuItems()).toEqual(["タブc", "タブd", "タブe", "タブf"]);
    // 「その他のタブ」のボタンは tab ではないので、tablist の外に置く
    const list = screen.getByRole("tablist", { name: "ドキュメント" });
    expect(list.contains(more())).toBe(false);
    expect(more().getAttribute("aria-haspopup")).toBe("menu");
    // タブの並びに溶け込ませるため、面のない ghost のボタンにする
    expect(more().className.split(" ")).not.toContain("bg-secondary");
    expect(more().className.split(" ")).toContain("hover:bg-secondary");
    // 外したタブも要素は残し、パネルの aria-labelledby の先を消さない
    const hiddenTab = document.getElementById(document.querySelectorAll('[role="tabpanel"]')[5]!.getAttribute("aria-labelledby")!);
    expect(hiddenTab?.hidden).toBe(true);
  });

  it("選択中のタブは、入りきらない位置にあっても並びに出す", () => {
    stubWidths(350);
    render(<ManyTabs initial="e" />);
    expect(visibleTabs()).toEqual(["タブa", "タブe"]);
    expect(selected()).toEqual(["タブe"]);
    expect(menuItems()).toEqual(["タブb", "タブc", "タブd", "タブf"]);
  });

  it("メニューから選ぶと onChange を呼び、選んだタブを並びに出して、フォーカスを移す", () => {
    stubWidths(350);
    const onChange = vi.fn();
    render(<ManyTabs onChange={onChange} />);
    act(() => {
      more().focus();
      fireEvent.click(more());
    });
    act(() => {
      fireEvent.click(screen.getByRole("menuitem", { name: "タブd" }));
    });
    expect(onChange).toHaveBeenCalledWith("d");
    expect(selected()).toEqual(["タブd"]);
    expect(visibleTabs()).toEqual(["タブa", "タブd"]);
    expect(document.activeElement).toBe(tab("タブd"));
    expect(screen.getByRole("tabpanel").textContent).toBe("パネルd");
  });

  it("矢印キーと Home・End は、並びに見えているタブだけで回る", () => {
    stubWidths(350);
    render(<ManyTabs />);
    tab("タブa").focus();
    fireEvent.keyDown(tab("タブa"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tab("タブb"));
    fireEvent.keyDown(tab("タブb"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("タブa"));
    fireEvent.keyDown(tab("タブa"), { key: "End" });
    expect(document.activeElement).toBe(tab("タブb"));
    expect(selected()).toEqual(["タブb"]);
  });

  it("Tabキーでは、選択中のタブ、「その他のタブ」のボタン、パネルの順に止まる", () => {
    stubWidths(350);
    render(<ManyTabs />);
    expect(tabbables()).toEqual([tab("タブa"), more(), screen.getByRole("tabpanel")]);
  });
});
