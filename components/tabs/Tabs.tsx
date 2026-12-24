"use client";

import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { Menu, MenuItem } from "../menu/Menu.js";
import { cn } from "../../lib/cn.js";
import { fitTabs } from "./fitTabs.js";

// タブ。WAI-ARIAのTabsのパターンに合わせて自作する（docs/components/tabs.md の「タブの作り方」）。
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
  /** Tab を直下に並べる。横幅に入りきらないタブは、末尾の「その他のタブ」のメニューにまとめる */
  children: ReactNode;
  /** タブの並びの名前。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 「その他のタブ」のメニューにまとめたタブ。Tab は、自分がまとめられたかを読み、並びから外す
const OverflowContext = createContext<ReadonlySet<string>>(new Set());

// 測った幅。タブの並びに使える幅、タブごとの幅、「その他のタブ」のボタンの幅
interface Widths {
  available: number;
  tabs: number[];
  more: number;
}

const sameWidths = (a: Widths | null, b: Widths) =>
  a !== null && a.available === b.available && a.more === b.more && a.tabs.length === b.tabs.length && a.tabs.every((w, i) => w === b.tabs[i]);

// 何をまとめたメニューかが名前だけで分かるように、「その他」ではなく「その他のタブ」にする
const OVERFLOW_LABEL = "その他のタブ";

// 左右の矢印キーで隣へ（端では反対の端へ回る）、Home・Endで最初と最後へ移り、移ったタブをすぐ選ぶ。
// 横幅に入りきらないタブは、末尾の「その他のタブ」のメニュー（Menu）にまとめる。選択中のタブはまとめず、いつも並びに出す
export function TabList({ children, className, ...props }: TabListProps) {
  const { value, onChange, baseId } = useTabs("TabList");
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLSpanElement>(null);
  // メニューから選んだタブ。選んだ後に並びに出たタブへ、フォーカスを移す
  const focusAfterChoose = useRef<string | null>(null);
  const [widths, setWidths] = useState<Widths | null>(null);

  // メニューの項目に名前を写すため、直下の Tab の value と名前を読む
  const items = Children.toArray(children)
    .filter((child): child is ReactElement<TabProps> => isValidElement(child) && child.type === Tab)
    .map(child => ({ value: child.props.value, label: child.props.children }));
  const selectedIndex = items.findIndex(item => item.value === value);
  const overflowed = new Set(
    widths && widths.tabs.length === items.length ? fitTabs({ ...widths, selected: selectedIndex }).map(i => items[i]!.value) : [],
  );
  const overflowing = overflowed.size > 0;

  // 幅を測る。jsdom では測れない（すべて0になり、すべてのタブが入りきる）ので、決め方は fitTabs のテストで確かめる
  const measure = useCallback(() => {
    if (!containerRef.current || !measureRef.current || !moreRef.current) return;
    const next: Widths = {
      available: containerRef.current.getBoundingClientRect().width,
      tabs: Array.from(measureRef.current.children, child => child.getBoundingClientRect().width),
      more: moreRef.current.getBoundingClientRect().width,
    };
    setWidths(prev => (sameWidths(prev, next) ? prev : next));
  }, []);

  // タブの増減や名前の変化は、描くたびに測り直す。値が変わらなければ描き直さない。
  // 描いた直後（画面に出す前）に測るので、入りきらないタブが一瞬はみ出して見えることはない
  useLayoutEffect(measure);

  // 外側の幅の変化（ウィンドウやサイドバーの開閉）と、書体の読み込みによる名前の幅の変化で測り直す
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const element of [containerRef.current, measureRef.current, moreRef.current]) {
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [measure]);

  // URLの値がどのタブにも当たらないと、Tabキーで止まるタブがなくなる。描くたびではなく、value が変わったときだけ知らせる
  useEffect(() => {
    if (listRef.current && !listRef.current.querySelector('[role="tab"][aria-selected="true"]')) {
      console.warn(`TabList: value="${value}" に当たる Tab がない。URLの値が当たらないときは、使う側で既定のタブに直す`);
    }
  }, [value]);

  // メニューから選んだタブは、選択中になって並びに出る。メニューが「その他のタブ」のボタンへ戻したフォーカスを、そのタブへ移す
  useEffect(() => {
    if (focusAfterChoose.current !== value) return;
    focusAfterChoose.current = null;
    listRef.current?.ownerDocument.getElementById(tabId(baseId, value))?.focus();
  }, [value, baseId]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Alt+← や ⌘← は、ブラウザの「戻る」に使う（TagGroup と同じ）
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    // メニューにまとめたタブ（hidden）は飛ばし、並びに見えているタブだけで回る
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([hidden])'));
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
    // 「その他のタブ」のボタンは tab ではないので、tablist の外（すぐ後ろ）に置く。tablist の子は tab だけにする（WAI-ARIA の Tabs）
    <div ref={containerRef} className={cn("relative flex min-w-0 items-center border-b", className)}>
      <div ref={listRef} role="tablist" onKeyDown={onKeyDown} className="flex min-w-0" {...props}>
        <OverflowContext.Provider value={overflowed}>{children}</OverflowContext.Provider>
      </div>
      {/* 入りきらないときだけ見せる。入りきるときも、幅を測るために置き、見えなくして操作と読み上げから外す */}
      <span
        ref={moreRef}
        className={overflowing ? "flex shrink-0" : "invisible absolute"}
        aria-hidden={!overflowing || undefined}
        inert={!overflowing}
      >
        {/* タブの並びに溶け込ませるため、枠のない ghost にする */}
        <Menu label={OVERFLOW_LABEL} variant="ghost">
          {items
            .filter(item => overflowed.has(item.value))
            .map(item => (
              <MenuItem
                key={item.value}
                onClick={() => {
                  focusAfterChoose.current = item.value;
                  onChange(item.value);
                }}
              >
                {item.label}
              </MenuItem>
            ))}
        </Menu>
      </span>
      {/* タブごとの幅を測るための写し。メニューにまとめたタブの幅も測れるように、すべてのタブを並べる。
          高さ0の層に閉じ込め、見えなくし、操作と読み上げから外す（画面を横にはみ出させない） */}
      <div
        ref={measureRef}
        aria-hidden="true"
        inert
        className="pointer-events-none invisible absolute inset-x-0 top-0 flex h-0 overflow-hidden"
      >
        {items.map(item => (
          <span key={item.value} className={cn(tabClassName, "shrink-0")}>
            <span className="text-trim">{item.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export interface TabProps {
  /** タブを見分ける値。TabPanel の value と同じにする。空白を含めない */
  value: string;
  /** タブの名前。パネルの中で同じ名前の見出しを繰り返さない。入りきらないときは、そのまま「その他のタブ」のメニューの項目の名前になる */
  children: ReactNode;
}

// タブの見た目。幅を測る写しとも共有する
const tabClassName =
  // lint-ignore SPACING-003 ずれの補正ではなく、選んだタブの下の線を、タブの並びの下の線（border-b）に重ねる（docs/spacing/scale.md の例外）
  "relative -mb-px inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-4 text-sm leading-none font-medium outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring " +
  // 下の線は ::after で描き、rounded-md の角で線が曲がらないようにする
  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5";

// 選択は、下の線と文字の色で示す。文字の太さは変えない（docs/interaction/states.md の「横に並ぶ要素の太さを、選択で変えない」）
export function Tab({ value, children }: TabProps) {
  const tabs = useTabs("Tab");
  const overflowed = useContext(OverflowContext);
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
      // 「その他のタブ」のメニューにまとめたタブは、並びから外す。要素は残し、パネルの aria-labelledby の先を消さない
      hidden={overflowed.has(value)}
      data-value={value}
      onClick={() => {
        if (!selected) tabs.onChange(value);
      }}
      className={cn(tabClassName, selected ? "text-foreground after:bg-foreground" : "text-muted-foreground")}
    >
      {/* 名前を字の高さに切り詰め、44pxの箱の中央に字を置く。並びの末尾の「その他のタブ」のボタン（Button も text-trim で包む）と、字の高さを揃える（docs/layout/alignment.md の LAYOUT-033） */}
      <span className="text-trim">{children}</span>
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
