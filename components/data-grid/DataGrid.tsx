"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { cn } from "../../lib/cn.js";
import { isImeKey } from "../../lib/ime.js";
import { Input } from "../input/Input.js";
import { Table, TableBody, TableHead, TableHeaderCell, TableRow } from "../table/Table.js";
import { headerAlign } from "../table/align.js";

export interface DataGridColumn {
  /** 列を見分ける名前。行の値（DataGridRow）のキーと onChange の columnKey に使う */
  key: string;
  /** 列の見出しの文言 */
  label: string;
  /** 編集できない列にする。セルに aria-readonly を付け、Enter と F2 で編集を始めない */
  readOnly?: boolean;
  /** 編集する入力欄に渡す inputMode。数値の列は numeric か decimal にする（docs/components/input.md の COMPONENTS-019） */
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  /** 列の見出しとセルの揃え（text-right）、折り返さない短い値（whitespace-nowrap）、折り返す列の最小の幅（min-w-48）だけに使う */
  className?: string;
}

/** 1行の値。id で行を見分け、ほかのキーに列ごとの値を文字列で持つ */
export interface DataGridRow {
  id: string;
  [columnKey: string]: string;
}

interface DataGridBaseProps {
  /** 列の並び。最初の列は行の見出し（th scope="row"）にする */
  columns: DataGridColumn[];
  /** 行の並び。値は使う側が持つ */
  rows: DataGridRow[];
  /** 編集を確定したとき（Enter、Tab、セルの外を押したとき）に、値が変わっていれば呼ぶ。値の保存は使う側で行う */
  onChange: (rowId: string, columnKey: string, value: string) => void;
  /** 操作のしかたを書いた補足の説明と結ぶ */
  "aria-describedby"?: string;
  /** 外側の配置（余白、幅、最大の高さ）だけに使う。max-h-96 などを渡すと、枠の中で縦にスクロールし、見出しの行を上端に固定する */
  className?: string;
}

/** 何の表かの名前は、aria-label か aria-labelledby のどちらかで必ず付ける */
export type DataGridProps = DataGridBaseProps &
  ({ "aria-label": string; "aria-labelledby"?: never } | { "aria-labelledby": string; "aria-label"?: never });

interface Position {
  row: number;
  col: number;
}

// 編集中のセル。編集の間に行や列が足されたり並べ替えられたりしても、同じセルを直し続けるように、番号ではなく id と key で覚える
interface Editing {
  rowId: string;
  columnKey: string;
  /** 編集中の値。確定するまで onChange では知らせない */
  draft: string;
}

// セル。編集していないときの今のセルは、フォーカスの輪を内側に描いて示す（隣のセルの線に重ねない）
const cellClass = "align-middle font-normal text-foreground outline-none focus:ring-2 focus:ring-inset focus:ring-ring";
// 文字のセルは44pxの高さ（表のセルの高さは最小の高さになる）にし、編集を始めたときの入力欄（Input、44px）と行の高さをそろえる。
// 余白は片方だけを付ける（cn はクラスの競合を解かない）
const cellViewClass = "h-11 px-4 py-2 leading-tight";
const cellEditClass = "p-0";
// 見出しの行は、枠の中で縦にスクロールしても上端に残す。固定した見出しのセルは、下の行が透けないように見出しの面（bg-muted）を塗る。
// border-collapse の線は固定したセルと一緒に動かないため、行の区切りの線は ::after で見出しのセルの下端に描く
const stickyHeaderClass = "sticky top-0 bg-muted after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border";

// 表計算のようにセルを編集する表（WAI-ARIA APG の Data Grid パターン）。
// ネイティブの表に role="grid" を付け、セルの移動は roving tabindex で受け持つ。
// 値は使う側が rows と onChange で持つ。今のセルと、編集中の値だけを部品の中に持つ
export function DataGrid({ columns, rows, onChange, className, ...props }: DataGridProps) {
  const baseId = useId();
  // 今のセルと、編集中の入力欄。どちらも同時に1つだけなので、描いた要素を ref で受け取る
  const currentCellRef = useRef<HTMLTableCellElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState<Position>({ row: 0, col: 0 });
  const [editing, setEditing] = useState<Editing | null>(null);
  // blur と Enter が続けて起きても、1回だけ確定する。state は描き直すまで古い値のままなので、ref でも持つ
  const editingRef = useRef<Editing | null>(null);
  // 描いた後に、今のセルへフォーカスを移すかどうか（矢印キー、編集の確定と取り消しのとき）
  const focusCell = useRef(false);
  const composingRef = useRef(false);

  const editingRow = editing ? rows.findIndex(row => row.id === editing.rowId) : -1;
  const editingCol = editing ? columns.findIndex(column => column.key === editing.columnKey) : -1;
  // 編集中は、編集しているセルを今のセルにする。行や列が減っても、今のセルを表の中に保つ
  const current: Position =
    editingRow >= 0 && editingCol >= 0
      ? { row: editingRow, col: editingCol }
      : {
          row: Math.max(0, Math.min(active.row, rows.length - 1)),
          col: Math.max(0, Math.min(active.col, columns.length - 1)),
        };

  useEffect(() => {
    if (!focusCell.current) return;
    focusCell.current = false;
    currentCellRef.current?.focus();
  });

  // 編集を始めたら、入力欄へフォーカスを移し、文字の末尾に入力の位置を置く（値を消さない）
  const editingKey = editing ? `${editing.rowId}\n${editing.columnKey}` : null;
  useEffect(() => {
    if (!editingKey) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, [editingKey]);

  function startEdit(position: Position) {
    const column = columns[position.col];
    const row = rows[position.row];
    if (!column || !row || column.readOnly) return;
    const next = { rowId: row.id, columnKey: column.key, draft: row[column.key] ?? "" };
    editingRef.current = next;
    setEditing(next);
  }

  // 編集を終える。commit なら、値が変わったときだけ onChange で知らせる
  function finishEdit(commit: boolean, returnFocus: boolean) {
    const edit = editingRef.current;
    if (!edit) return;
    editingRef.current = null;
    composingRef.current = false;
    const row = rows.find(r => r.id === edit.rowId);
    if (commit && row && edit.draft !== (row[edit.columnKey] ?? "")) onChange(edit.rowId, edit.columnKey, edit.draft);
    setEditing(null);
    setActive(current);
    if (returnFocus) focusCell.current = true;
  }

  // from はキーを押したセル。state の今のセルではなく、フォーカスのあるセルから移る
  function onCellKeyDown(from: Position, event: KeyboardEvent<HTMLElement>) {
    // 編集中の入力欄のキーは、入力欄の側で受ける。Alt+← は、ブラウザの「戻る」に使う
    if (event.target !== event.currentTarget || event.altKey) return;
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      startEdit(from);
      return;
    }
    const lastRow = rows.length - 1;
    const lastCol = columns.length - 1;
    const ctrl = event.ctrlKey || event.metaKey;
    // 端では止まる（反対の端へは回らない。APG の Data Grid と同じ）
    const next = {
      ArrowLeft: () => ({ row: from.row, col: Math.max(0, from.col - 1) }),
      ArrowRight: () => ({ row: from.row, col: Math.min(lastCol, from.col + 1) }),
      ArrowUp: () => ({ row: Math.max(0, from.row - 1), col: from.col }),
      ArrowDown: () => ({ row: Math.min(lastRow, from.row + 1), col: from.col }),
      // Ctrl（Mac では Command）を押しながらなら、表の最初と最後のセルへ移る
      Home: () => (ctrl ? { row: 0, col: 0 } : { row: from.row, col: 0 }),
      End: () => (ctrl ? { row: lastRow, col: lastCol } : { row: from.row, col: lastCol }),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    const target = next();
    if (target.row === from.row && target.col === from.col) return;
    focusCell.current = true;
    setActive(target);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // かな漢字の変換を確定する Enter と Esc では、編集を終えない
    if (isImeKey(event.nativeEvent) || composingRef.current) return;
    if (event.key === "Enter") {
      // フォームの中に置いても、送信しない
      event.preventDefault();
      finishEdit(true, true);
    } else if (event.key === "Escape") {
      // ダイアログの中に置いても、ダイアログを閉じずに編集だけを取り消す
      event.preventDefault();
      event.stopPropagation();
      finishEdit(false, true);
    }
    // Tab と Shift+Tab は止めない。blur で確定し、フォーカスは表の外の次（前）の要素へ移る
  }

  const colHeaderId = (col: number) => `${baseId}-col-${col}`;
  const rowHeaderId = (row: number) => `${baseId}-row-${row}`;

  return (
    // 幅が足りないときは、枠の中だけを横にスクロールする。セルへ移るとブラウザがセルを見える位置へ送るので、
    // 枠にフォーカスを付けなくてもキーボードでスクロールできる（docs/layout/mobile.md の LAYOUT-017）。
    // 使う側が className で高さ（max-h-96 など）を決めたときは、縦も枠の中でスクロールし、見出しの行を枠の上端に固定する。
    // scroll-pt-9 は、上へ移ったセルが固定した見出しの行（約34px）の下に隠れないように、見える位置へ送るときの上の余白にする
    <div className={cn("w-full overflow-auto scroll-pt-9", className)}>
      <Table role="grid" {...props}>
        <TableHead>
          <TableRow>
            {columns.map((column, col) => (
              <TableHeaderCell key={column.key} id={colHeaderId(col)} className={cn(stickyHeaderClass, column.className)}>
                {column.label}
              </TableHeaderCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={row.id}>
              {columns.map((column, col) => {
                const position = { row: rowIndex, col };
                const isCurrent = rowIndex === current.row && col === current.col;
                const isEditing = editing !== null && rowIndex === editingRow && col === editingCol;
                // 最初の列は行の見出しにし、ほかの列へ移ったときも、どの行かを読み上げで伝える
                const Cell = col === 0 ? "th" : "td";
                return (
                  <Cell
                    key={column.key}
                    id={col === 0 ? rowHeaderId(rowIndex) : undefined}
                    scope={col === 0 ? "row" : undefined}
                    ref={isCurrent ? currentCellRef : undefined}
                    // roving tabindex：Tabキーで止まるのは今のセルだけ。編集中は入力欄に止まり、セルには止まらない
                    tabIndex={isCurrent && !isEditing ? 0 : -1}
                    aria-readonly={column.readOnly || undefined}
                    onFocus={event => {
                      if (event.target === event.currentTarget && !isCurrent) setActive(position);
                    }}
                    onKeyDown={event => onCellKeyDown(position, event)}
                    onDoubleClick={() => {
                      if (!isEditing) startEdit(position);
                    }}
                    className={cn(cellClass, isEditing ? cellEditClass : cellViewClass, headerAlign(column.className), column.className)}
                  >
                    {isEditing ? (
                      <Input
                        ref={inputRef}
                        value={editing.draft}
                        inputMode={column.inputMode}
                        // 入力欄の既定の幅（20文字分）で列を広げない。幅はセルに合わせる
                        size={1}
                        // 列の見出しと行の見出しを名前にする（「数量 りんご」）。行の見出しの列なら、列の見出しだけ
                        aria-labelledby={col === 0 ? colHeaderId(col) : `${colHeaderId(col)} ${rowHeaderId(rowIndex)}`}
                        onChange={event => {
                          const edit = editingRef.current;
                          if (!edit) return;
                          const next = { ...edit, draft: event.target.value };
                          editingRef.current = next;
                          setEditing(next);
                        }}
                        onKeyDown={onInputKeyDown}
                        onCompositionStart={() => (composingRef.current = true)}
                        onCompositionEnd={() => (composingRef.current = false)}
                        // Tab で表の外へ出たときと、別のセルを押したときは確定する（表計算と同じ）
                        onBlur={() => finishEdit(true, false)}
                      />
                    ) : (
                      row[column.key]
                    )}
                  </Cell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
