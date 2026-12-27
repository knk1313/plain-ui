"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { CloseButton } from "../close-button/CloseButton.js";
import { useDiscardOnClose } from "../dialog/useDiscardOnClose.js";
import { useModalDialog } from "../dialog/useModalDialog.js";
import { cn } from "../../lib/cn.js";

// 設定モーダル。左に項目の一覧、右に選んだ項目の設定の内容を置くダイアログ（docs/components/settings-modal.md）。
// 開閉とフォーカスの管理は、Dialog、Drawer と同じく useModalDialog に任せる。
// 保存していない変更があるときの閉じる前の確認は、Dialog と同じく useDiscardOnClose に任せる。
// 項目の一覧は、縦に並ぶ tablist にする（WAI-ARIA の Tabs のパターン。選んだ項目は使う側が value と onChange で持つ）。
// 768px未満では、一覧と内容を1つずつ見せ、項目を押すと内容へ、「設定の一覧に戻る」で一覧へ切り替える

// 項目と内容を結ぶ id。value は id の一部になるので、空白を含めない
const tabId = (baseId: string, value: string) => `${baseId}-tab-${value}`;
const panelId = (baseId: string, value: string) => `${baseId}-panel-${value}`;

export interface SettingsSectionProps {
  /** 項目を見分ける値。SettingsModal の value と onChange で使う。空白を含めない */
  value: string;
  /** 一覧に出す項目の名前（例：通知）。内容の中で、同じ名前の見出しを繰り返さない */
  label: string;
  /** 項目の設定の内容 */
  children: ReactNode;
}

// 1つの項目。SettingsModal が直下の SettingsSection から value と label を読み、一覧と内容に分けて描く。
// 単独では何も描かない
export function SettingsSection(_props: SettingsSectionProps): null {
  return null;
}

export interface SettingsModalProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、暗幕、右上の閉じるボタン（×）、中のボタンで閉じたとき。open を false にする */
  onClose: () => void;
  /** 見出し（例：設定）。aria-labelledby でダイアログと項目の一覧の名前になる */
  title: string;
  /** 選んでいる項目の value。開き直したときやURLから開いたときに、同じ項目を出せるように使う側で持つ */
  value: string;
  /** 項目を選んだとき（押したとき、矢印キー・Home・Endで移ったとき）に、選んだ項目の value で呼ぶ */
  onChange: (value: string) => void;
  /**
   * 送信している間 true にする。Escキー、暗幕、右上の閉じるボタン（×）のどれでも閉じなくする。
   * × は押せなくするが、フォーカスは外さない（Dialog の pending と同じ）
   */
  pending?: boolean;
  /**
   * 保存していない変更がある間 true にする。Escキー、暗幕、右上の閉じるボタン（×）で閉じようとしたときに、
   * 閉じる前に変更を破棄するかの確認を重ねて出す。破棄したときだけ onClose を呼ぶ（Dialog の dirty と同じ）
   */
  dirty?: boolean;
  /** SettingsSection を直下に並べる。別の部品で包まない */
  children: ReactNode;
}

// 768px未満で見せる側。768px以上では、どちらでも一覧と内容を並べて見せる
type View = "list" | "content";

export function SettingsModal({ open, onClose, title, value, onChange, pending = false, dirty = false, children }: SettingsModalProps) {
  const { requestClose, dismissible, onCloseRequest, confirmDialog } = useDiscardOnClose({ open, onClose, pending, dirty });
  const { ref, handlers } = useModalDialog({ open, onClose, closeOnBackdrop: true, dismissible, onCloseRequest });
  const baseId = useId();
  const titleId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  // Button は ref を受け取らない（React 18 にも対応するため）ので、包む要素から「設定の一覧に戻る」を探す
  const backRef = useRef<HTMLDivElement>(null);
  // 内容の側の、スクロールする入れ物
  const contentRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("list");
  // 一覧と内容を切り替えた後に、フォーカスを移す先。切り替えで隠れた要素にフォーカスを残さない
  const focusAfterSwitch = useRef<View | null>(null);

  const sections = Children.toArray(children)
    .filter((child): child is ReactElement<SettingsSectionProps> => isValidElement(child) && child.type === SettingsSection)
    .map(child => child.props);
  const current = sections.find(section => section.value === value);

  // 開き直したら、768px未満では一覧から見せる
  useEffect(() => {
    if (open) setView("list");
  }, [open]);

  // 内容の入れ物は、すべての項目で1つを使い回す。前の項目でスクロールした位置を残さず、選んだ項目を先頭から見せる。
  // 途中から見えてから動かないように、画面に出す前に戻す
  useLayoutEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }, [value]);

  // value がどの項目にも当たらないと、Tabキーで止まる項目がなくなる。value が変わったときだけ知らせる
  useEffect(() => {
    if (open && !current) {
      console.warn(`SettingsModal: value="${value}" に当たる SettingsSection がない。当たらないときは、使う側で既定の項目に直す`);
    }
  }, [open, value, current]);

  // 768px未満で切り替えたら、内容では「設定の一覧に戻る」へ、一覧では選んでいた項目へフォーカスを移す。
  // 768px以上では「設定の一覧に戻る」を描いても見せない（md:hidden）ので、項目を押してもフォーカスを動かさない
  useEffect(() => {
    const target = focusAfterSwitch.current;
    focusAfterSwitch.current = null;
    const back = backRef.current?.querySelector("button");
    if (target === "content" && back && isShown(back)) back.focus();
    if (target === "list") listRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  }, [view]);

  function showContent() {
    focusAfterSwitch.current = "content";
    setView("content");
  }

  function showList() {
    focusAfterSwitch.current = "list";
    setView("list");
  }

  // 上下の矢印キーで隣へ（端では反対の端へ回る）、Home・Endで最初と最後へ移り、移った項目をすぐ選ぶ（Tabs と同じ自動の選択）。
  // 移っただけでは、768px未満でも内容へ切り替えない。切り替えるのは、押したとき（Enterキー、Spaceキーを含む）だけにする
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(event.target as HTMLButtonElement);
    if (index === -1) return;
    const last = tabs.length - 1;
    const next = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[next]!;
    tab.focus();
    if (next !== index) onChange(tab.dataset.value!);
  }

  return (
    <>
      {/* 確認のダイアログを先に置く（後片付けの順。Dialog と同じ。useDiscardOnClose を参照） */}
      {confirmDialog}
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        {...handlers}
        // 一覧と内容を並べるため、Dialog（w-lg）より広くし、項目を切り替えても大きさが変わらないように高さを決める。
        // 幅と高さの上限はブラウザの既定（画面の幅と高さから余白を引いた値）に任せ、はみ出す分は一覧と内容の中でスクロールする
        className="m-auto h-160 w-3xl rounded-lg bg-popover p-0 text-popover-foreground shadow-lg backdrop:bg-overlay/50"
      >
        {/* 閉じるボタンは、見た目では見出しの右に置くが、DOM では一覧と内容の後ろに置く（DialogFrame と同じ）。
            showModal() は中の最初のフォーカスできる要素へフォーカスを移すので、開いた直後は選んでいる項目にフォーカスが乗る */}
        <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)]">
          <h2 id={titleId} className="col-start-1 row-start-1 flex items-center py-2 pl-6 text-xl font-semibold leading-normal">
            {title}
          </h2>
          <div className="col-span-full row-start-2 flex min-h-0 border-t">
            <div
              ref={listRef}
              role="tablist"
              aria-orientation="vertical"
              aria-labelledby={titleId}
              onKeyDown={onKeyDown}
              // 768px以上は左に幅を決めて並べる。768px未満は、一覧を見せている間だけ幅いっぱいに出す
              className={cn(
                "w-full shrink-0 space-y-1 overflow-y-auto p-2 md:block md:w-56 md:border-r",
                view === "content" ? "hidden" : "block",
              )}
            >
              {sections.map(section => {
                const selected = section.value === value;
                return (
                  <button
                    key={section.value}
                    type="button"
                    role="tab"
                    id={tabId(baseId, section.value)}
                    aria-selected={selected}
                    aria-controls={panelId(baseId, section.value)}
                    // roving tabindex：Tabキーで止まるのは選んでいる項目だけ。ほかの項目へは矢印キーで移る
                    tabIndex={selected ? 0 : -1}
                    data-value={section.value}
                    onClick={() => {
                      if (!selected) onChange(section.value);
                      showContent();
                    }}
                    // 768px以上は、選んでいる項目を NavLink の今いる項目と同じ色と太さで示す。
                    // 768px未満の一覧は、押して内容へ進む並びなので、選択を示さず、右に進む印を出す
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2 rounded-md px-4 py-2 text-left text-sm text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring",
                      selected && "md:bg-accent md:font-semibold md:text-accent-foreground md:hover:bg-accent",
                    )}
                  >
                    <span className="flex-1">{section.label}</span>
                    <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground md:hidden" />
                  </button>
                );
              })}
            </div>
            <div ref={contentRef} className={cn("min-w-0 flex-1 overflow-y-auto md:block", view === "list" ? "hidden" : "block")}>
              {/* 768px未満で内容を見せている間だけ、一覧へ戻るボタンと、項目の名前を出す。
                  768px以上では一覧が隣に見えているので出さない（タブの名前を見出しで繰り返さない、COMPONENTS-013） */}
              <div ref={backRef} className="space-y-2 px-2 pt-2 md:hidden">
                <Button variant="ghost" onClick={showList}>
                  <ChevronLeftIcon aria-hidden="true" className="size-4" />
                  設定の一覧に戻る
                </Button>
                {current && <h3 className="px-4 text-lg font-medium leading-normal">{current.label}</h3>}
              </div>
              {/* 選んでいない項目の内容は、要素だけを hidden で残し（aria-controls の先を消さない）、中身は描かない（TabPanel と同じ） */}
              {sections.map(section => {
                const selected = section.value === value;
                return (
                  <div
                    key={section.value}
                    role="tabpanel"
                    id={panelId(baseId, section.value)}
                    aria-labelledby={tabId(baseId, section.value)}
                    hidden={!selected}
                    // 中にフォーカスできる要素がなくても、選んでいる項目の次にTabキーで内容へ移れるようにする
                    tabIndex={0}
                    className="space-y-6 p-6 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    {selected && section.children}
                  </div>
                );
              })}
            </div>
          </div>
          {/* 見出しの行の中で中央に揃える。閉じられない間は aria-disabled にし、押しても何もしない（DialogFrame と同じ） */}
          <div className="col-start-2 row-start-1 flex items-center py-2 pr-2">
            <CloseButton
              aria-disabled={!dismissible || undefined}
              onClick={() => {
                if (dismissible) requestClose();
              }}
            />
          </div>
        </div>
      </dialog>
    </>
  );
}

// 描かれていて、display: none の中にないか。768px未満だけに出す要素が、今見えているかを確かめる
function isShown(element: HTMLElement): boolean {
  return element.getClientRects().length > 0;
}
