"use client";

import { useEffect, type OlHTMLAttributes, type ReactNode } from "react";
import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, type LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { Spinner } from "../spinner/Spinner.js";

/** 手順の状態。done は済み、running は実行中、pending は待ち、failed は失敗 */
export type AgentStepStatus = "done" | "running" | "pending" | "failed";

export interface AgentStepsProps extends Omit<OlHTMLAttributes<HTMLOListElement>, "children"> {
  /** 手順（AgentStep）を、エージェントが進める順に並べる */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// エージェントの作業の手順を、進める順に並べる一覧。順に意味があるので、ネイティブの ol にする。
// 利用者がチェックして済みにする TaskList とは分ける（docs/components/agent-steps.md）
export function AgentSteps({ children, className, ...props }: AgentStepsProps) {
  return (
    <ol className={cn("space-y-2", className)} {...props}>
      {children}
    </ol>
  );
}

export interface AgentStepProps {
  /** 手順の名前。「関係するページを検索する」のように、何をするかを書く */
  title: string;
  /** 手順の状態。印と文字の両方で示す */
  status: AgentStepStatus;
  /** 手順の補足。失敗の理由や、手順の結果（「5件のページを見つけた」）を書く */
  detail?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 状態ごとの文字。印や色だけでなく、文字でも状態を示す（COMPONENTS-117）
const STATUS_LABEL: Record<AgentStepStatus, string> = {
  done: "済み",
  running: "実行中",
  pending: "待ち",
  failed: "失敗",
};

// 状態ごとの印と色。同じ意味には Banner と同じ形を使う（docs/icon.md の ICON-004）。実行中は、回る Spinner にする
const STATUS_ICON: Record<Exclude<AgentStepStatus, "running">, { icon: LucideIcon; className: string }> = {
  done: { icon: CircleCheckIcon, className: "text-success-icon" },
  pending: { icon: CircleDashedIcon, className: "text-icon" },
  failed: { icon: CircleAlertIcon, className: "text-danger-icon" },
};

// 状態の文字の色。失敗だけを danger の文字にし、ほかは補足の文字と同じ色にする
const STATUS_TEXT: Record<AgentStepStatus, string> = {
  done: "text-muted-foreground",
  running: "text-foreground",
  pending: "text-muted-foreground",
  failed: "text-danger-text",
};

// 手順の1項目。左に状態の印、右に名前と、その下に状態の文字と補足を並べる
export function AgentStep({ title, status, detail, className }: AgentStepProps) {
  // 名前のない手順を1回だけ知らせる
  const untitled = !title.trim();
  useEffect(() => {
    if (untitled) console.warn("AgentStep: title に手順の名前を渡す");
  }, [untitled]);

  const Icon = status === "running" ? undefined : STATUS_ICON[status].icon;
  const icon = Icon ? (
    <Icon aria-hidden="true" className={cn("size-4", STATUS_ICON[status as Exclude<AgentStepStatus, "running">].className)} />
  ) : (
    // 回転は、動きを減らす設定では止まる（Spinner の決まり）。止まっても「実行中」の文字で分かる。色は外の枠の text-icon を受け継ぐ
    <Spinner />
  );

  return (
    // 実行中の手順は、aria-current="step" で今の手順として読み上げる
    <li aria-current={status === "running" ? "step" : undefined} className={cn("flex items-start gap-2 text-sm leading-relaxed", className)}>
      {/* 印は、名前の1行目の高さの枠（h-lh）に入れて、1行目に揃える（docs/layout/alignment.md の並びの揃え） */}
      <span className="flex h-lh w-5 shrink-0 items-center text-icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-foreground">{title}</p>
        <p className={STATUS_TEXT[status]}>
          {STATUS_LABEL[status]}
          {detail && <span className="text-muted-foreground">：{detail}</span>}
        </p>
      </div>
    </li>
  );
}
