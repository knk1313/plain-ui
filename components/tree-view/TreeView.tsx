"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export interface TreeViewItem {
  /** 項目を見分ける値。ツリーの中で重ならない文字列にする */
  id: string;
  /** 項目の名前 */
  label: string;
  /** 名前の前に置くアイコン（フォルダ、ファイル）。大きさ（size-4）と aria-hidden="true" を付けて渡す */
  icon?: ReactNode;
  /** 入れ子の項目。1つ以上あると、開閉できる項目になる */
  children?: TreeViewItem[];
}

export interface TreeViewProps {
  /** ツリーの名前（「フォルダ」）。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 項目の並び */
  items: TreeViewItem[];
  /** 選択中の項目の id。渡すと、選択を使う側で持つ。何も選ばないときは null */
  value?: string | null;
  /** value を省いたときの、初めの選択 */
  defaultValue?: string | null;
  /** 項目を選んだとき（押したとき、Enter キー、Space キー）に、その id で呼ぶ */
  onChange?: (id: string) => void;
  /** 初めに開いておく項目の id。開いた後の開閉は、部品の中に持つ */
  defaultExpanded?: string[];
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 開いている項目をたどった、見えている項目の並び。矢印キーで移る順になる
interface VisibleItem {
  item: TreeViewItem;
  parentId: string | null;
}

function visibleItems(items: TreeViewItem[], expanded: Set<string>, parentId: string | null = null): VisibleItem[] {
  return items.flatMap(item => [
    { item, parentId },
    ...(item.children?.length && expanded.has(item.id) ? visibleItems(item.children, expanded, item.id) : []),
  ]);
}

const hasChildren = (item: TreeViewItem) => Boolean(item.children?.length);

// ツリービュー。入れ子の項目を開閉し、1つを選ぶ。複数の選択とドラッグは作らない（docs/components/tree-view.md）。
// WAI-ARIA の Tree View パターンで作る：role="tree" の中に role="treeitem" を入れ子の role="group" で並べ、
// フォーカスはロービングの tabindex で1つの項目だけに置く。キーボードの操作は handleKeyDown に書く
export function TreeView({ items, value, defaultValue = null, onChange, defaultExpanded = [], className, ...props }: TreeViewProps) {
  const [internal, setInternal] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : internal;
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  const visible = visibleItems(items, expanded);

  // Tab キーで止まる項目。選択中の項目が見えていればそれ、なければ最初の項目
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const tabStop =
    visible.find(v => v.item.id === focusedId)?.item.id ?? visible.find(v => v.item.id === selected)?.item.id ?? visible[0]?.item.id;

  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  // キーボードで移った項目へ、描いた後にフォーカスを動かす
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  useEffect(() => {
    if (pendingFocus === null) return;
    itemRefs.current.get(pendingFocus)?.focus();
    setPendingFocus(null);
  }, [pendingFocus]);

  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("TreeView: aria-label か aria-labelledby で、ツリーの名前を付ける");
  }, [unlabeled]);

  function select(id: string) {
    if (value === undefined) setInternal(id);
    if (id !== selected) onChange?.(id);
  }

  function moveTo(id: string) {
    setFocusedId(id);
    setPendingFocus(id);
  }

  function setOpen(id: string, open: boolean) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLLIElement>, { item, parentId }: VisibleItem) => {
    // 入れ子の項目のキーは、その項目だけで受ける。親の項目へ伝わらないようにする
    if (event.target !== event.currentTarget) return;
    // Alt+← や ⌘← は、ブラウザの「戻る」に使う（TagGroup と同じ）
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const position = visible.findIndex(v => v.item.id === item.id);
    const open = expanded.has(item.id);
    let handled = true;
    switch (event.key) {
      case "ArrowDown":
        if (position < visible.length - 1) moveTo(visible[position + 1].item.id);
        break;
      case "ArrowUp":
        if (position > 0) moveTo(visible[position - 1].item.id);
        break;
      case "ArrowRight":
        // 閉じた親は開き、開いた親は最初の子へ移る。子のない項目では何もしない
        if (hasChildren(item)) {
          if (!open) setOpen(item.id, true);
          else moveTo(item.children![0].id);
        }
        break;
      case "ArrowLeft":
        // 開いた親は閉じ、それ以外は親の項目へ移る
        if (hasChildren(item) && open) setOpen(item.id, false);
        else if (parentId !== null) moveTo(parentId);
        break;
      case "Home":
        moveTo(visible[0].item.id);
        break;
      case "End":
        moveTo(visible[visible.length - 1].item.id);
        break;
      case "Enter":
      case " ":
        select(item.id);
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  };

  const handleClick = (event: MouseEvent<HTMLLIElement>, item: TreeViewItem) => {
    // 押された項目を、event.target から最も近い treeitem で決める。入れ子の子を押したときに、親の項目でも受けないようにする
    const target = event.target as HTMLElement;
    if (target.closest('[role="treeitem"]') !== event.currentTarget) return;
    setFocusedId(item.id);
    // 開閉の印を押したときは開閉だけ、行のほかの所を押したときは選ぶ
    if (target.closest("[data-tree-toggle]")) setOpen(item.id, !expanded.has(item.id));
    else select(item.id);
  };

  function renderItems(list: TreeViewItem[], level: number, parentId: string | null): ReactNode {
    return list.map((item, i) => {
      const parent = hasChildren(item);
      const open = parent && expanded.has(item.id);
      const isSelected = item.id === selected;
      return (
        <li
          key={item.id}
          ref={el => {
            if (el) itemRefs.current.set(item.id, el);
            else itemRefs.current.delete(item.id);
          }}
          role="treeitem"
          aria-level={level}
          aria-setsize={list.length}
          aria-posinset={i + 1}
          aria-expanded={parent ? open : undefined}
          aria-selected={isSelected}
          tabIndex={item.id === tabStop ? 0 : -1}
          onKeyDown={event => handleKeyDown(event, { item, parentId })}
          onClick={event => handleClick(event, item)}
          onFocus={event => {
            if (event.target === event.currentTarget) setFocusedId(item.id);
          }}
          // フォーカスの輪は、入れ子の子まで囲まないように、この項目の行（直下の div）にだけ描く
          // lint-ignore INTERACTION-013 輪は treeitem ではなく直下の行に [&:focus-visible>div]:ring-2 で描く（docs/components/tree-view.md の「ツリービューの作り方」）
          className="outline-none [&:focus-visible>div]:ring-2 [&:focus-visible>div]:ring-ring"
        >
          <div
            // 階層ごとに 1.5rem（24px）ずつ字下げする。階層の数で決まる値なので、クラスではなく style で渡す
            style={{ paddingInlineStart: `${(level - 1) * 1.5}rem` }}
            className={cn(
              "flex min-h-11 cursor-pointer items-center rounded-md pe-4 text-sm leading-tight",
              isSelected ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-secondary",
            )}
          >
            {/* 開閉の印。押せる範囲は44×44px。キーボードでは、項目の上で左右の矢印キーで開閉する。
                子のない項目にも同じ幅の空きを置き、名前の先頭をそろえる */}
            <span data-tree-toggle={parent || undefined} aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center">
              {parent && (
                <ChevronRightIcon
                  aria-hidden="true"
                  className={cn("size-4 text-icon transition-transform duration-150 motion-reduce:transition-none", open && "rotate-90")}
                />
              )}
            </span>
            {item.icon && <span className="me-2 flex shrink-0 items-center text-icon">{item.icon}</span>}
            <span className="min-w-0 py-2 break-words">{item.label}</span>
          </div>
          {parent && open && (
            <ul role="group">{renderItems(item.children!, level + 1, item.id)}</ul>
          )}
        </li>
      );
    });
  }

  return (
    <ul role="tree" className={className} {...props}>
      {renderItems(items, 1, null)}
    </ul>
  );
}
