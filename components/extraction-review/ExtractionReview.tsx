"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, PencilIcon, XIcon } from "lucide-react";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import { Input } from "../input/Input.js";
import { cn } from "../../lib/cn.js";

/** AIが抽出した1項目 */
export interface ExtractedItem {
  /** 全体で重ならない文字列 */
  id: string;
  /** 項目の名前（「請求日」） */
  label: string;
  /** 抽出した値 */
  value: string;
  /** 信頼度。0〜1。省くと出さない */
  confidence?: number;
  /** 元データの根拠。選んだときに詳細へ出す。元データの種類（PDF、画像、表）は問わず、呼び出し側が要素で渡す */
  source?: ReactNode;
}

/** 項目ごとの判断。accepted は承認、rejected は要修正、edited は値を直して承認 */
export type ExtractionDecision = { status: "accepted" | "rejected" } | { status: "edited"; value: string };

export interface ExtractionReviewProps {
  items: ExtractedItem[];
  /** 項目ごとの判断。キーのない項目は未確認。使う側で持つ */
  decisions: Record<string, ExtractionDecision>;
  /** 判断を変えるときに呼ぶ。undefined は取り消して未確認に戻す */
  onDecide: (id: string, decision: ExtractionDecision | undefined) => void;
  /** 選んでいる項目の id。使う側で持つ。元データの該当箇所を強調する処理は、この値を見て使う側で行う */
  selectedId?: string;
  /** 項目を選んだとき（開いたとき）に呼ぶ。閉じたときは undefined */
  onSelect: (id: string | undefined) => void;
  /** 信頼度がこの値より低い項目に「要確認」を付ける。省いたときは 0.8 */
  lowConfidence?: number;
  /** 項目がないときの文。省いたときは「抽出した項目はありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

const statusBadges = {
  accepted: { variant: "success", label: "承認済み" },
  edited: { variant: "success", label: "修正して承認" },
  rejected: { variant: "danger", label: "要修正" },
} as const;

function Row({ item, decision, selected, low, onDecide, onSelect }: {
  item: ExtractedItem;
  decision?: ExtractionDecision;
  selected: boolean;
  low: boolean;
  onDecide: ExtractionReviewProps["onDecide"];
  onSelect: ExtractionReviewProps["onSelect"];
}) {
  const bodyId = useId();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.value);
  const [emptyError, setEmptyError] = useState(false);
  const value = decision?.status === "edited" ? decision.value : item.value;
  const badge = decision ? statusBadges[decision.status] : undefined;
  const rowRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 「値を直す」を押すとボタンが消えるので、直す入力欄へフォーカスを移す
  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  // 判断を変えたときと、直し終えたときは、押したボタンが消えるか別のボタンに替わる。フォーカスを失わないように、
  // 先に項目の行へ移す（docs/a11y.md の A11Y-006）。行の名前には、新しい値と状態が入る
  const focusRow = () => rowRef.current?.focus({ preventScroll: true });
  const decide = (next: ExtractionDecision | undefined) => {
    focusRow();
    onDecide(item.id, next);
  };

  const save = () => {
    const next = draft.trim();
    if (next === "") {
      setEmptyError(true);
      return;
    }
    setEmptyError(false);
    decide({ status: "edited", value: next });
    setEditing(false);
  };

  return (
    <li>
      <button
        ref={rowRef}
        type="button"
        aria-expanded={selected}
        aria-controls={bodyId}
        onClick={() => onSelect(selected ? undefined : item.id)}
        className={cn(
          "grid min-h-11 w-full grid-cols-[1fr_2.5rem_6rem_1rem] items-center gap-x-4 gap-y-1 px-4 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring md:grid-cols-[30%_1fr_2.5rem_6rem_1rem]",
          selected && "bg-secondary",
        )}
      >
        <span className="text-sm text-muted-foreground">{item.label}</span>
        <span className="order-last col-span-4 min-w-0 truncate text-sm font-medium md:order-none md:col-span-1">{value}</span>
        {/* 信頼度、要確認の印、状態は、それぞれ決まった幅の列に置き、行をまたいで縦にそろえる */}
        <span className="w-10 text-right text-xs text-muted-foreground">
          {item.confidence !== undefined && (
            <>
              <span className="sr-only">信頼度：</span>
              {Math.round(item.confidence * 100)}%
            </>
          )}
        </span>
        <span className="flex w-24 justify-start">
          {badge ? <Badge variant={badge.variant}>{badge.label}</Badge> : low ? <Badge variant="warning">要確認</Badge> : <Badge variant="neutral">未確認</Badge>}
        </span>
        <ChevronDownIcon aria-hidden="true" className={cn("size-4 text-icon", selected && "rotate-180")} />
      </button>
      <div id={bodyId} hidden={!selected} className="space-y-4 border-t bg-background px-4 py-4">
        {item.source && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">元データの根拠</p>
            <div className="rounded-md border bg-secondary px-4 py-2 text-sm">{item.source}</div>
          </div>
        )}
        {editing ? (
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={event => {
              event.preventDefault();
              save();
            }}
          >
            <Input ref={inputRef} aria-label={`${item.label}の値`} aria-invalid={emptyError || undefined} aria-describedby={emptyError ? `${bodyId}-error` : undefined} value={draft} onChange={event => { setDraft(event.target.value); setEmptyError(false); }} className="min-w-0 flex-1" />
            <Button type="submit" variant="primary">保存</Button>
            <p id={`${bodyId}-error`} role="alert" className="w-full text-sm text-danger-text empty:hidden">{emptyError && "値を入力してください。"}</p>
            <Button onClick={() => { focusRow(); setEditing(false); setDraft(value); }}>やめる</Button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {decision ? (
              <Button variant="ghost" onClick={() => decide(undefined)}>取り消す</Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => decide({ status: "accepted" })}>
                  <CheckIcon aria-hidden="true" className="size-4 text-primary-icon" />
                  承認
                </Button>
                <Button onClick={() => decide({ status: "rejected" })}>
                  <XIcon aria-hidden="true" className="size-4 text-icon" />
                  要修正
                </Button>
              </>
            )}
            <Button variant="ghost" onClick={() => { setDraft(value); setEditing(true); }}>
              <PencilIcon aria-hidden="true" className="size-4 text-icon" />
              値を直す
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

// AIが元データから抽出した項目を、元データの根拠と照らして、項目ごとに承認、要修正、修正にする。
// 元データを見せる処理は持たず、根拠は項目の source で受ける（docs/components/extraction-review.md）
export function ExtractionReview({ items, decisions, onDecide, selectedId, onSelect, lowConfidence = 0.8, emptyMessage = "抽出した項目はありません。", className }: ExtractionReviewProps) {
  if (items.length === 0) return <p className={cn("text-sm text-muted-foreground", className)}>{emptyMessage}</p>;
  const pending = items.filter(item => !decisions[item.id]).length;
  const rejected = items.filter(item => decisions[item.id]?.status === "rejected").length;
  return (
    <div className={cn("space-y-4", className)}>
      <p role="status" className="text-sm">
        {items.length}項目中{pending}件が未確認
        {rejected > 0 && <span className="text-danger-text">（要修正{rejected}件）</span>}
      </p>
      <ul className="divide-y rounded-lg border">
        {items.map(item => (
          <Row
            key={item.id}
            item={item}
            decision={decisions[item.id]}
            selected={item.id === selectedId}
            low={item.confidence !== undefined && item.confidence < lowConfidence}
            onDecide={onDecide}
            onSelect={onSelect}
          />
        ))}
      </ul>
    </div>
  );
}
