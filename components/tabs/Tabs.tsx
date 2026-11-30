"use client";

import { createContext, useContext, useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";

// タブ。WAI-ARIAのTabsのパターンに合わせて自作する（docs/components.md の「タブの作り方」）。
// 選択は使う側が value と onChange で持ち、URLから読めるようにする（部品の中に状態を持たない）

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
  baseId: string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs(name: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (!context) throw new Error(`${name}: Tabs の中に置く`);
  return context;
}

// タブとパネルを結ぶ id。value は aria-controls などの id の一部になるので、空白を含めない
const tabId = (baseId: string, value: string) => `${baseId}-tab-${value}`;
const panelId = (baseId: string, value: string) => `${baseId}-panel-${value}`;

export interface TabsProps {
  /** 選択中のタブの value。URLのクエリなどから読んだ値を渡す */
  value: string;
  /** タブを選んだとき（押したとき、矢印キー・Home・Endで移ったとき）。選んだタブの value を受け取り、URLに書く */
  onChange: (value: string) => void;
  /** TabList と TabPanel を並べる */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

export function Tabs({ value, onChange, children, className }: TabsProps) {
  const baseId = useId();
  return (
    <TabsContext.Provider value={{ value, onChange, baseId }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

export interface TabListProps {
  /** Tab を並べる */
  children: ReactNode;
  /** タブの並びの名前。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 左右の矢印キーで隣へ（端では反対の端へ回る）、Home・Endで最初と最後へ移り、移ったタブをすぐ選ぶ
export function TabList({ children, className, ...props }: TabListProps) {
  const { value, onChange } = useTabs("TabList");
  const listRef = useRef<HTMLDivElement>(null);
  // URLの値がどのタブにも当たらないと、Tabキーで止まるタブがなくなる。描くたびではなく、value が変わったときだけ知らせる
  useEffect(() => {
    if (listRef.current && !listRef.current.querySelector('[role="tab"][aria-selected="true"]')) {
      console.warn(`TabList: value="${value}" に当たる Tab がない。URLの値が当たらないときは、使う側で既定のタブに直す`);
    }
  }, [value]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const current = tabs.indexOf(event.target as HTMLButtonElement);
    if (current === -1) return;
    const last = tabs.length - 1;
    const next = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[next]!;
    tab.focus();
    if (next !== current) onChange(tab.dataset.value!);
  }

  return (
    <div ref={listRef} role="tablist" onKeyDown={onKeyDown} className={cn("flex border-b", className)} {...props}>
      {children}
    </div>
  );
}

export interface TabProps {
  /** タブを見分ける値。TabPanel の value と同じにする。空白を含めない */
  value: string;
  /** タブの名前。パネルの中で同じ名前の見出しを繰り返さない */
  children: ReactNode;
}

// 選択は、下の線と文字の色で示す。文字の太さは変えない（docs/interaction.md の「横に並ぶ要素の太さを、選択で変えない」）
export function Tab({ value, children }: TabProps) {
  const tabs = useTabs("Tab");
  const selected = tabs.value === value;
  return (
    <button
      type="button"
      role="tab"
      id={tabId(tabs.baseId, value)}
      aria-selected={selected}
      aria-controls={panelId(tabs.baseId, value)}
      // roving tabindex：Tabキーで止まるのは選択中のタブだけ。ほかのタブへは矢印キーで移る
      tabIndex={selected ? 0 : -1}
      data-value={value}
      onClick={() => {
        if (!selected) tabs.onChange(value);
      }}
      className={cn(
        "relative -mb-px inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-4 text-sm leading-none font-medium outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring",
        // 下の線は ::after で描き、rounded-md の角で線が曲がらないようにする
        "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5",
        selected ? "text-foreground after:bg-foreground" : "text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

export interface TabPanelProps {
  /** 対応する Tab の value */
  value: string;
  /** パネルの中身。タブの名前と同じ見出しは置かない */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 選ばれていないパネルは、要素だけを hidden で残し（aria-controls の先を消さない）、中身は描かない
export function TabPanel({ value, children, className }: TabPanelProps) {
  const tabs = useTabs("TabPanel");
  const selected = tabs.value === value;
  return (
    <div
      role="tabpanel"
      id={panelId(tabs.baseId, value)}
      aria-labelledby={tabId(tabs.baseId, value)}
      hidden={!selected}
      // 中にフォーカスできる要素がなくても、選択中のタブの次にTabキーでパネルへ移れるようにする
      tabIndex={0}
      className={cn("rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      {selected && children}
    </div>
  );
}
