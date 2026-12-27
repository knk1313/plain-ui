"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { CheckIcon, ChevronDownIcon, FileCodeIcon, XIcon } from "lucide-react";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import { Segment, SegmentedControl } from "../segmented-control/SegmentedControl.js";
import { cn } from "../../lib/cn.js";

/** 差分の1行。context は変わらない行、add は足した行、remove は消した行 */
export interface DiffLine {
  type: "context" | "add" | "remove";
  /** 行の文字。インデントも含める */
  content: string;
  /** 変更前のファイルでの行番号。add のときは省く */
  oldNumber?: number;
  /** 変更後のファイルでの行番号。remove のときは省く */
  newNumber?: number;
}

/** 承認か却下を決める単位。連続した変更の塊（hunk） */
export interface DiffHunk {
  /** 全体で重ならない文字列。decisions のキーになる */
  id: string;
  /** 塊の名前（関数の名前など）。省くと行の範囲だけを出す */
  title?: string;
  lines: DiffLine[];
}

/** 1つのファイルの差分 */
export interface DiffFile {
  /** 全体で重ならない文字列 */
  id: string;
  /** ファイルのパス */
  path: string;
  /** 変更の見出し（「返金のルールを直す」）。省くとパスだけを出す */
  title?: string;
  hunks: DiffHunk[];
}

export type DiffDecision = "accepted" | "rejected";
export type DiffView = "unified" | "split";

export interface DiffReviewProps {
  /** レビューする差分。呼び出し側のデータをそのまま渡す */
  files: DiffFile[];
  /** 塊ごとの判断。キーは hunk の id。キーがない塊は未確認。使う側で持つ */
  decisions: Record<string, DiffDecision>;
  /**
   * 判断を変えるときに呼ぶ。1つの塊も、ファイルの「すべて」も、全体の「すべて」も、同じ関数で受ける。
   * decision が undefined のときは、判断を取り消して未確認に戻す
   */
  onDecide: (hunkIds: string[], decision: DiffDecision | undefined) => void;
  /** 表示の形の初めの値。省いたときは unified。切り替えは部品の中で持つ */
  defaultView?: DiffView;
  /** ファイルを初めからたたんでおくか。省いたときは開いておく */
  defaultCollapsed?: boolean;
  /** 差分がないときに出す文。省いたときは「変更はありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 行の種類ごとの見た目。色だけで伝えず、先頭の印（+、−）も付ける（docs/color.md）
const lineStyles: Record<DiffLine["type"], string> = {
  context: "",
  add: "bg-success-surface text-success-surface-foreground",
  remove: "bg-danger-surface text-danger-surface-foreground",
};
const lineMarks: Record<DiffLine["type"], string> = { context: "", add: "+", remove: "−" };
const lineLabels: Record<DiffLine["type"], string> = { context: "", add: "追加", remove: "削除" };

function count(lines: DiffLine[], type: DiffLine["type"]) {
  return lines.filter(line => line.type === type).length;
}

function range(lines: DiffLine[]): string | undefined {
  const numbers = lines.map(line => line.newNumber ?? line.oldNumber).filter((n): n is number => n !== undefined);
  if (numbers.length === 0) return undefined;
  const first = Math.min(...numbers);
  const last = Math.max(...numbers);
  return first === last ? `${first}行目` : `${first}〜${last}行目`;
}

// 分割表示のために、消した行と足した行を、同じ位置に並べる。連続した remove と add を順に組にする
function pairLines(lines: DiffLine[]): { left?: DiffLine; right?: DiffLine }[] {
  const rows: { left?: DiffLine; right?: DiffLine }[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.type === "context") {
      rows.push({ left: line, right: line });
      i++;
      continue;
    }
    const removed: DiffLine[] = [];
    const added: DiffLine[] = [];
    while (i < lines.length && lines[i]!.type !== "context") {
      (lines[i]!.type === "remove" ? removed : added).push(lines[i]!);
      i++;
    }
    for (let k = 0; k < Math.max(removed.length, added.length); k++) rows.push({ left: removed[k], right: added[k] });
  }
  return rows;
}

function Code({ line, side }: { line?: DiffLine; side: "old" | "new" }) {
  // 左右の表示で、組になる行がない側の空きの行。1行ぶんの高さを持たせ、続く行が反対側の行とずれないようにする（文字の大きさと行の高さは、下の行と同じにする）
  if (!line) return <div data-diff-blank="" aria-hidden="true" className="h-lh bg-secondary font-mono text-sm leading-relaxed" />;
  const number = side === "old" ? line.oldNumber : line.newNumber;
  return (
    <div className={cn("flex font-mono text-sm leading-relaxed", lineStyles[line.type])}>
      <span aria-hidden="true" className={cn("w-10 shrink-0 select-none px-2 text-right", line.type === "context" && "text-muted-foreground")}>{number}</span>
      <span aria-hidden="true" className="w-4 shrink-0 select-none">{lineMarks[line.type]}</span>
      {/* 色や印を見られない人にも、追加と削除が分かるようにする */}
      {line.type !== "context" && <span className="sr-only">{lineLabels[line.type]}：</span>}
      <code className="min-w-0 flex-1 whitespace-pre pr-2">{line.content}</code>
    </div>
  );
}

function HunkView({
  hunk,
  view,
  decision,
  onDecide,
}: {
  hunk: DiffHunk;
  view: DiffView;
  decision?: DiffDecision;
  onDecide: (decision: DiffDecision | undefined) => void;
}) {
  const titleId = useId();
  const label = [hunk.title, range(hunk.lines)].filter(Boolean).join("　");
  const sectionRef = useRef<HTMLElement>(null);

  // 判断を変えると、押したボタンが「取り消す」やバッジに替わる。フォーカスを失ったり、替わった別のボタンに残ったりしないように、
  // 先に塊へ移す（docs/a11y.md の A11Y-006）。塊からは、A と R でも、Tab キーで中のボタンへ移っても、判断を直せる
  const decide = (next: DiffDecision | undefined) => {
    sectionRef.current?.focus({ preventScroll: true });
    onDecide(next);
  };

  // 塊にフォーカスがあるとき、A で承認、R で却下する。変換中と、修飾キーつきは使わない
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "a") onDecide("accepted");
    else if (key === "r") onDecide("rejected");
    else return;
    event.preventDefault();
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby={titleId}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="overflow-hidden rounded-md border outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 bg-secondary px-4 py-2 text-sm">
        <h4 id={titleId} className="min-w-0 truncate font-medium">{label}</h4>
        {decision ? (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => decide(undefined)}>取り消す</Button>
            <Badge variant={decision === "accepted" ? "success" : "danger"}>{decision === "accepted" ? "承認済み" : "却下済み"}</Badge>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" aria-keyshortcuts="R" onClick={() => decide("rejected")}>
              <XIcon aria-hidden="true" className="size-4 text-icon" />
              却下
            </Button>
            <Button size="sm" variant="secondary" aria-keyshortcuts="A" onClick={() => decide("accepted")}>
              <CheckIcon aria-hidden="true" className="size-4 text-icon" />
              承認
            </Button>
          </div>
        )}
      </div>
      {view === "unified" ? (
        <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="コードの差分">
          <div className="min-w-max">
            {hunk.lines.map((line, i) => (
              <Code key={i} line={line} side={line.type === "remove" ? "old" : "new"} />
            ))}
          </div>
        </div>
      ) : (
        // 左右は、ちょうど半分ずつに固定し、それぞれの中で横にスクロールする
        <div className="grid grid-cols-2 divide-x">
          {(["old", "new"] as const).map(side => (
            <div key={side} className="min-w-0 overflow-x-auto" tabIndex={0} role="group" aria-label={side === "old" ? "変更前のコード" : "変更後のコード"}>
              <div className="min-w-max">
                {pairLines(hunk.lines).map((row, i) => (
                  <Code key={i} line={side === "old" ? row.left : row.right} side={side} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function FileView({
  file,
  view,
  decisions,
  onDecide,
  defaultCollapsed,
}: {
  file: DiffFile;
  view: DiffView;
  decisions: Record<string, DiffDecision>;
  onDecide: DiffReviewProps["onDecide"];
  defaultCollapsed: boolean;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const bodyId = useId();
  const lines = file.hunks.flatMap(hunk => hunk.lines);
  const pending = file.hunks.filter(hunk => !decisions[hunk.id]);
  return (
    <section className="rounded-lg border">
      <h3>
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          onClick={() => setCollapsed(!collapsed)}
          className="flex min-h-11 w-full items-start gap-2 rounded-lg px-4 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-lh shrink-0 items-center"><FileCodeIcon aria-hidden="true" className="size-4 text-icon" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{file.title ?? file.path}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {file.title && <>{file.path}　</>}
              <span className="text-success-text">+{count(lines, "add")}</span> <span className="text-danger-text">−{count(lines, "remove")}</span>
              {collapsed && <>　{pending.length > 0 ? `${pending.length}件が未確認` : "確認済み"}</>}
            </span>
          </span>
          <span className="flex h-lh shrink-0 items-center"><ChevronDownIcon aria-hidden="true" className={cn("size-4 text-icon", !collapsed && "rotate-180")} /></span>
        </button>
      </h3>
      <div id={bodyId} hidden={collapsed} className="space-y-4 border-t p-4">
        {file.hunks.map(hunk => (
          <HunkView key={hunk.id} hunk={hunk} view={view} decision={decisions[hunk.id]} onDecide={decision => onDecide([hunk.id], decision)} />
        ))}
      </div>
    </section>
  );
}

// コード変更の差分を、変更の塊（hunk）ごとに承認か却下する。判断は使う側で持ち（decisions）、
// 塊、ファイル、全体の操作はどれも onDecide で受ける（docs/components/diff-review.md）。
// 行ごとの判断は持たない。塊の一部だけを採るときは、使う側で塊を分けて渡す
export function DiffReview({ files, decisions, onDecide, defaultView = "unified", defaultCollapsed = false, emptyMessage = "変更はありません。", className }: DiffReviewProps) {
  const [view, setView] = useState<DiffView>(defaultView);
  const all = files.flatMap(file => file.hunks);
  const pending = all.filter(hunk => !decisions[hunk.id]);
  const accepted = all.filter(hunk => decisions[hunk.id] === "accepted").length;
  const rejected = all.filter(hunk => decisions[hunk.id] === "rejected").length;

  if (all.length === 0) {
    return <p className={cn("text-sm text-muted-foreground", className)}>{emptyMessage}</p>;
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex justify-end">
        <SegmentedControl aria-label="差分の表示" value={view} onChange={value => setView(value as DiffView)}>
          <Segment value="unified">統合</Segment>
          <Segment value="split">左右</Segment>
        </SegmentedControl>
      </div>
      {files.map(file => (
        <FileView key={file.id} file={file} view={view} decisions={decisions} onDecide={onDecide} defaultCollapsed={defaultCollapsed} />
      ))}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border px-4 py-2">
        <div className="space-y-2">
          {/* 件数の読み上げは、判断が変わったときに1回だけ伝える */}
          <p role="status" className="text-sm">
            {all.length}件中{pending.length}件が未確認
            <span className="text-muted-foreground">（承認{accepted}件、却下{rejected}件）</span>
          </p>
          {/* 件数と同じ内容なので、読み上げには含めない */}
          <div aria-hidden="true" className="flex h-2 w-40 gap-1">
            <span className="rounded-full bg-success-icon" style={{ flexGrow: accepted }} />
            <span className="rounded-full bg-danger-icon" style={{ flexGrow: rejected }} />
            <span className="rounded-full bg-secondary" style={{ flexGrow: pending.length }} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => onDecide(pending.map(h => h.id), "rejected")} disabled={pending.length === 0}>
            すべて却下
          </Button>
          <Button variant="primary" onClick={() => onDecide(pending.map(h => h.id), "accepted")} disabled={pending.length === 0}>
            すべて承認
          </Button>
        </div>
      </div>
    </div>
  );
}
