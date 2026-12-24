"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { SearchIcon } from "lucide-react";
import { useModalDialog } from "../dialog/useModalDialog.js";
import { isImeKey } from "../../lib/ime.js";

export interface CommandPaletteItem {
  /** 項目を見分ける値。items の中で重ねない */
  id: string;
  /** 一覧に出す名前。「ドキュメントを作成する」「ゴミ箱を開く」のように、何が起きるかを書く。絞り込みにも使う */
  label: string;
  /** 見出し。同じ見出しの項目を、初めに出てきた順にまとめる。省いた項目は、見出しのないまとまりにする */
  group?: string;
  /** 名前のほかに、絞り込みに使う語（別の言い方、英語の名前など）。一覧には出さない */
  keywords?: string[];
  /** 項目のショートカットの表示（例：`⌘N`、`Ctrl+N`）。表示するだけで、キーの登録は使う側で行う */
  shortcut?: string;
  /** 選んだときの処理。パレットを閉じてから呼ぶ */
  onSelect: () => void;
}

export interface CommandPaletteProps {
  /** 開いているか。開閉は使う側で持つ */
  open: boolean;
  /** Escキー、暗幕で閉じたとき、項目を選んだとき。open を false にする */
  onClose: () => void;
  /** 項目。並べた順に出す（見出しのあるものは、見出しごとにまとめる） */
  items: CommandPaletteItem[];
  /** パレットと入力欄の名前。省いたときは「操作や画面を検索」 */
  label?: string;
  /** 入力欄のプレースホルダ。入力例だけを書く */
  placeholder?: string;
  /** 合う項目が0件のときに出す文。省いたときは「一致する操作や画面がありません。」 */
  emptyMessage?: string;
}

// 全角と半角、大文字と小文字をそろえる（Combobox と同じ）
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

// 名前か、絞り込みの語のどれかに部分一致すれば合う
function matches(item: CommandPaletteItem, query: string): boolean {
  const word = normalize(query);
  return [item.label, ...(item.keywords ?? [])].some(text => normalize(text).includes(word));
}

interface Section {
  group: string | undefined;
  items: CommandPaletteItem[];
}

// 見出しごとに、初めに出てきた順でまとめる
function toSections(items: CommandPaletteItem[]): Section[] {
  const sections: Section[] = [];
  for (const item of items) {
    const section = sections.find(s => s.group === item.group);
    if (section) section.items.push(item);
    else sections.push({ group: item.group, items: [item] });
  }
  return sections;
}

// 操作や画面を名前で探して実行するパレット。Dialog と同じく、ネイティブの <dialog> を showModal() で最前面の層に出し、
// 開閉とフォーカスの管理は useModalDialog に任せる。中は Combobox と同じ形（WAI-ARIA の Combobox パターン）で、
// フォーカスを入力欄に置いたまま、指している項目を aria-activedescendant で伝える
// （docs/components/command-palette.md の「コマンドパレットの作り方」）。最前面の層に出るので、z-index は付けない
export function CommandPalette({
  open,
  onClose,
  items,
  label = "操作や画面を検索",
  placeholder,
  emptyMessage = "一致する操作や画面がありません。",
}: CommandPaletteProps) {
  const { ref, handlers } = useModalDialog({ open, onClose, closeOnBackdrop: true });
  const id = useId();
  const listId = `${id}-list`;
  const composingRef = useRef(false);

  // 入力欄の文字と、絞り込みに使う語。変換中は入力欄の文字だけが変わり、語は確定してから変える
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  // 指している項目（絞った後の並びの番号）。Enterキーで実行する
  const [active, setActive] = useState(0);

  // 開くたびに、前に入力した語を消し、先頭の項目を指す
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setText("");
      setQuery("");
      setActive(0);
    }
  }

  const trimmed = query.trim();
  const filtered = trimmed === "" ? items : items.filter(item => matches(item, trimmed));
  const sections = toSections(filtered);
  // 見出しでまとめた後の、画面に出る順の並び。矢印キーはこの順で移る
  const ordered = sections.flatMap(section => section.items);
  const activeItem = ordered[Math.min(active, ordered.length - 1)];
  const optionId = (item: CommandPaletteItem) => `${id}-option-${items.indexOf(item)}`;

  // 矢印キーで移った項目が、一覧の見えている範囲に入るようにする
  useEffect(() => {
    if (!open || !activeItem) return;
    ref.current?.ownerDocument.getElementById(optionId(activeItem))?.scrollIntoView?.({ block: "nearest" });
    // optionId は id と items から決まるので、activeItem だけを見ればよい
  }, [open, activeItem]);

  // パレットを閉じてから、項目の処理を呼ぶ。閉じた後のフォーカスの戻しが先に決まり、
  // 項目からダイアログを開いたときも、開いた要素を正しく受け取れる（Menu と同じ順）
  function run(item: CommandPaletteItem) {
    onClose();
    item.onSelect();
  }

  function narrow(next: string) {
    setQuery(next);
    setActive(0);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // かな漢字の変換中の矢印キー、Enterキー、Escキーは、変換の操作に使う。Escキーでパレットを閉じない
    if (isImeKey(e.nativeEvent) || composingRef.current) {
      if (e.key === "Escape") e.preventDefault();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (ordered.length === 0) return;
      const current = Math.min(active, ordered.length - 1);
      const direction = e.key === "ArrowDown" ? 1 : -1;
      // 端では反対の端へ回る
      setActive((current + direction + ordered.length) % ordered.length);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      if (activeItem) run(activeItem);
    }
    // Escキーは、ネイティブの <dialog> に任せてパレットを閉じる
  }

  return (
    <dialog
      ref={ref}
      aria-label={label}
      {...handlers}
      // 幅は Dialog とそろえ、幅と高さの上限はブラウザの既定（画面から余白を引いた値）に任せる
      className="m-auto w-lg rounded-lg bg-popover p-0 text-popover-foreground shadow-lg backdrop:bg-overlay/50"
    >
      <div className="border-b p-2">
        {/* 見た目は SearchField とそろえる。開いた直後は、showModal() が中の最初の要素であるこの入力欄へフォーカスを移す */}
        <div className="flex min-h-11 items-center gap-2 rounded-md border border-input bg-background px-4 text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
          <SearchIcon aria-hidden="true" className="size-4 shrink-0 text-icon" />
          <input
            type="text"
            role="combobox"
            aria-label={label}
            aria-autocomplete="list"
            // 一覧はいつも出ているので、開いた状態として伝える
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeItem ? optionId(activeItem) : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            value={text}
            onChange={e => {
              const next = e.target.value;
              setText(next);
              // 変換中の読みでは絞らず、確定してから絞る
              if (composingRef.current) return;
              narrow(next);
            }}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={e => {
              composingRef.current = false;
              narrow(e.currentTarget.value);
            }}
            className="min-w-0 flex-1 self-stretch bg-transparent py-2 text-base outline-none"
          />
        </div>
      </div>
      {/* 高さを決めておき、絞っても入力欄の位置を動かさない。はみ出す分は、この中だけでスクロールする。
          一覧を押しても、フォーカスを入力欄に残す */}
      <div className="h-80 overflow-y-auto p-1" onMouseDown={e => e.preventDefault()}>
        <div id={listId} role="listbox" aria-label={label}>
          {sections.map(section => {
            const options = section.items.map(item => {
              const isActive = item === activeItem;
              return (
                <div
                  key={item.id}
                  id={optionId(item)}
                  role="option"
                  // Combobox と同じく、aria-selected は Enterキーで実行する項目に付ける
                  aria-selected={isActive}
                  data-active={isActive || undefined}
                  onClick={() => run(item)}
                  // 項目は Combobox の候補と同じ高さ、余白、角の丸み、指したときの面にする
                  className="flex min-h-11 cursor-default items-center gap-4 rounded-md px-4 py-2 text-base hover:bg-secondary data-active:bg-secondary"
                >
                  <span className="min-w-0 flex-1 break-words">{item.label}</span>
                  {/* 読み上げでも、名前の後ろにショートカットを伝える */}
                  {item.shortcut && <kbd className="shrink-0 font-sans text-sm text-muted-foreground">{item.shortcut}</kbd>}
                </div>
              );
            });
            if (section.group === undefined) return <div key="" role="presentation">{options}</div>;
            const headingId = `${id}-group-${sections.indexOf(section)}`;
            return (
              <div key={section.group} role="group" aria-labelledby={headingId}>
                <div id={headingId} role="presentation" className="px-4 pb-1 pt-2 text-sm text-muted-foreground">
                  {section.group}
                </div>
                {options}
              </div>
            );
          })}
        </div>
        {ordered.length === 0 && (
          // 読み上げには、下の role="status" で伝える
          <p aria-hidden="true" className="px-4 py-2 text-sm text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </div>
      {/* 0件になったことを、フォーカスを動かさずに読み上げで伝える。中身が変わる前から置いておく */}
      <span role="status" className="sr-only">
        {open && ordered.length === 0 ? emptyMessage : ""}
      </span>
    </dialog>
  );
}

export interface CommandPaletteShortcut {
  /** 画面に出すショートカットの表示。macOS と iOS では `⌘K`、ほかでは `Ctrl+K` */
  label: string;
  /** 開くボタンの aria-keyshortcuts に渡す値。macOS と iOS では `Meta+K`、ほかでは `Control+K` */
  ariaKeyShortcuts: string;
}

// macOS と iOS か。サーバーで描くときは false とし、ブラウザで描き直す
function isApplePlatform(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || nav.platform || nav.userAgent);
}

const subscribeNothing = () => () => {};

// ⌘K（macOS と iOS）と Ctrl+K（ほか）で onOpen を呼ぶ。使う側が、パレットを置く画面で1回だけ呼ぶ。
// macOS では Ctrl+K を受けない（入力欄で行の後ろを消す、OS のキーの操作を奪わないため）。
// 返す値は、開くボタンに出すショートカットの表示と aria-keyshortcuts の値
export function useCommandPaletteShortcut(onOpen: () => void): CommandPaletteShortcut {
  const apple = useSyncExternalStore(subscribeNothing, isApplePlatform, () => false);
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  });

  useEffect(() => {
    function handleKeyDown(e: globalThis.KeyboardEvent) {
      if (e.isComposing || e.repeat || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      const modifier = apple ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
      if (!modifier) return;
      // ブラウザの既定の操作（Ctrl+K のアドレスバーでの検索など）より先に受け取る
      e.preventDefault();
      onOpenRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [apple]);

  return apple ? { label: "⌘K", ariaKeyShortcuts: "Meta+K" } : { label: "Ctrl+K", ariaKeyShortcuts: "Control+K" };
}
