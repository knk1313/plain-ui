"use client";

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Chip } from "../chip/Chip.js";
import { cn } from "../../lib/cn.js";

// タググループ。Chip を <ul> に並べ、外す操作のキーボードと、外した後のフォーカスを受け持つ（docs/components/tag-group.md の「タググループの作り方」）。
// WAI-ARIA の grid や listbox にはせず、ネイティブの <ul> と、Chip の外すボタン（<button>）に roving tabindex を足して作る。
// 並べるタグと、外したタグを消すことは使う側が持つ（items と onRemove）

export interface TagGroupItem {
  /** タグを見分ける値。並びの中で重ならない文字列にする */
  key: string;
  /** チップの文字。絞り込みなら「状態：共有中」のように、項目と値を書く */
  label: string;
}

// 外せるときは、onRemove、removeLabel、onEmpty を必ずそろえて渡す。足りない組み合わせを型で防ぐ
type RemoveProps =
  | {
      /** 外すボタンを押したとき、Delete キーか Backspace キーを押したときに、そのタグの key で呼ぶ。items から消すのは使う側 */
      onRemove: (key: string) => void;
      /** 外すボタンの読み上げの名前。何を外すかを含める（例：item => `「${item.label}」の絞り込みを外す`） */
      removeLabel: (item: TagGroupItem) => string;
      /** 外す操作で最後のタグが items から消えた後に呼ぶ。操作を続けられる場所（「絞り込み」のボタン、トークン入力の入力欄など）へフォーカスを移す */
      onEmpty: () => void;
    }
  | { onRemove?: undefined; removeLabel?: undefined; onEmpty?: undefined };

export type TagGroupProps = RemoveProps & {
  /** 並べるタグ。並べた順に出す。0件のときは何も描かない */
  items: readonly TagGroupItem[];
  /** タグの並びの名前（「かけている絞り込み」）。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
};

export function TagGroup({ items, onRemove, removeLabel, onEmpty, className, ...props }: TagGroupProps) {
  const listRef = useRef<HTMLUListElement>(null);
  // roving tabindex：Tabキーで止まるタグの key。最後にフォーカスを受けたタグにし、なければ（消えたときも）先頭にする
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const tabStopKey = items.some(item => item.key === activeKey) ? activeKey : (items[0]?.key ?? null);
  // 外す操作をしたタグと、その位置。使う側が items から消した後に、隣のタグへフォーカスを移すために覚えておく
  const removing = useRef<{ key: string; index: number } | null>(null);

  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("TagGroup: aria-label か aria-labelledby で、タグの並びの名前を付ける");
  }, [unlabeled]);

  // 外したタグが items から消えたら、同じ位置のタグ（次のタグ）へ、末尾だったら前のタグへ、
  // すべて消えたら onEmpty を呼んで、使う側にフォーカスを移させる（docs/a11y.md の A11Y-006）。
  // 使う側がまだ消していない（確かめている、送っている）間は待ち、消えたときに移す
  useEffect(() => {
    const removed = removing.current;
    if (!removed || items.some(item => item.key === removed.key)) return;
    removing.current = null;
    if (items.length === 0) {
      onEmpty?.();
      return;
    }
    const next = Math.min(removed.index, items.length - 1);
    setActiveKey(items[next]!.key);
    listRef.current?.children[next]?.querySelector("button")?.focus();
  }, [items, onEmpty]);

  if (items.length === 0) return null;

  function remove(index: number) {
    const item = items[index];
    if (!item || !onRemove) return;
    removing.current = { key: item.key, index };
    onRemove(item.key);
  }

  // フォーカスを受けたタグを、Tabキーで止まるタグにする（マウスで押したとき、使う側がフォーカスを移したときも）
  function onFocus(event: FocusEvent<HTMLUListElement>) {
    const index = indexOf(event.target);
    if (index !== -1) setActiveKey(items[index]!.key);
  }

  function indexOf(target: EventTarget) {
    if (!(target instanceof HTMLButtonElement) || !listRef.current) return -1;
    return Array.from(listRef.current.children).findIndex(li => li.contains(target));
  }

  // 左右の矢印キーで隣のタグへ、Home・Endで最初と最後のタグへ移る。端では回らず、イベントを使う側へそのまま渡す
  // （トークン入力が、末尾のタグの右矢印キーで入力欄へ戻せるようにするため）。Delete キーと Backspace キーで外す
  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = indexOf(event.target);
    if (current === -1) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove(current);
      return;
    }
    const last = items.length - 1;
    const next = {
      ArrowRight: current < last ? current + 1 : undefined,
      ArrowLeft: current > 0 ? current - 1 : undefined,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    listRef.current?.children[next]?.querySelector("button")?.focus();
  }

  return (
    <ul
      ref={listRef}
      onFocus={onRemove ? onFocus : undefined}
      onKeyDown={onRemove ? onKeyDown : undefined}
      // チップの間は gap-2 で離し、隣のチップの外すボタンと押せる範囲を重ねない（docs/components/chip.md）
      className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
      {...props}
    >
      {items.map((item, index) => (
        <li key={item.key} className="flex min-w-0 max-w-full">
          {onRemove ? (
            <Chip
              onRemove={() => remove(index)}
              removeLabel={removeLabel(item)}
              removeTabIndex={item.key === tabStopKey ? 0 : -1}
            >
              {item.label}
            </Chip>
          ) : (
            <Chip>{item.label}</Chip>
          )}
        </li>
      ))}
    </ul>
  );
}
