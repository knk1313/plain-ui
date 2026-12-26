import { useId, type ReactNode } from "react";
import { ChevronDownIcon, CircleAlertIcon, CircleCheckIcon, CircleSlashIcon } from "lucide-react";
import { Spinner } from "../spinner/Spinner.js";
import { cn } from "../../lib/cn.js";

export type RunStepStatus = "running" | "completed" | "failed" | "cancelled";
/** 手順の種類。reasoning は推論、tool はツールの呼び出し、wait は待ち */
export type RunStepKind = "reasoning" | "tool" | "wait";

/** 実行の1手順 */
export interface RunStep {
  /** 全体で重ならない文字列 */
  id: string;
  /** 手順の名前（「ファイルを読む」） */
  label: string;
  kind?: RunStepKind;
  /** 実行の開始からの経過ミリ秒 */
  start: number;
  /** かかった時間（ミリ秒）。実行中は、いままでの時間 */
  duration: number;
  status: RunStepStatus;
  /** 入れ子の親の id。親の下に字下げして並べる。並びは、親の直後に子を置く */
  parentId?: string;
  /** 選んだときに行の下へ出す、入力や出力、ログ。呼び出し側が組む */
  detail?: ReactNode;
}

export interface RunWaterfallProps {
  steps: RunStep[];
  /** 選んでいる手順の id。使う側で持つ */
  selectedId?: string;
  /** 手順を押したときに呼ぶ。選んでいる手順をもう一度押したときは undefined */
  onSelect: (id: string | undefined) => void;
  /** 全体の長さ（ミリ秒）。省いたときは、いちばん遅い終わりまで */
  total?: number;
  /** 手順がないときの文。省いたときは「実行の記録はありません。」 */
  emptyMessage?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

const statusLabels: Record<RunStepStatus, string> = { running: "実行中", completed: "完了", failed: "失敗", cancelled: "中止" };
const kindLabels: Record<RunStepKind, string> = { reasoning: "推論", tool: "ツール", wait: "待ち" };
// 棒の色。失敗だけ danger、待ちは薄い面にし、色だけでなく状態の文字も添える
const barStyles: Record<RunStepStatus, string> = {
  running: "bg-primary",
  completed: "bg-success-icon",
  failed: "bg-danger-icon",
  cancelled: "bg-secondary border border-input",
};

// 単位は、丸めた後の値で選ぶ。丸める前の値で選ぶと、「1000ミリ秒」「60.0秒」「1分60秒」になる
export function formatDuration(ms: number): string {
  if (Math.round(ms) < 1000) return `${Math.round(ms)}ミリ秒`;
  const tenths = (ms / 1000).toFixed(1);
  if (Number(tenths) < 60) return `${tenths}秒`;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
}

function depthOf(step: RunStep, byId: Map<string, RunStep>): number {
  let depth = 0;
  for (let p = step.parentId ? byId.get(step.parentId) : undefined; p && depth < 8; p = p.parentId ? byId.get(p.parentId) : undefined) depth++;
  return depth;
}

function StatusIcon({ status }: { status: RunStepStatus }) {
  if (status === "running") return <Spinner />;
  const Icon = status === "completed" ? CircleCheckIcon : status === "failed" ? CircleAlertIcon : CircleSlashIcon;
  const color = status === "completed" ? "text-success-icon" : status === "failed" ? "text-danger-icon" : "text-icon";
  return <Icon aria-hidden="true" className={cn("size-4", color)} />;
}

// エージェントの実行を、手順ごとの時間の帯で見せる。時間の軸は、全体の長さに対する割合で描くので、幅が変わっても崩れない。
// 狭い画面では、名前の下に帯を置く。詳細は、選んだ手順の下に開く（docs/components/run-waterfall.md）
export function RunWaterfall({ steps, selectedId, onSelect, total, emptyMessage = "実行の記録はありません。", className }: RunWaterfallProps) {
  const detailId = useId();
  if (steps.length === 0) return <p className={cn("text-sm text-muted-foreground", className)}>{emptyMessage}</p>;
  const length = Math.max(total ?? Math.max(...steps.map(s => s.start + s.duration)), 1);
  const byId = new Map(steps.map(s => [s.id, s]));
  const ticks = [0, length / 2, length];

  return (
    <div className={cn("text-sm", className)}>
      {/* 軸。行と同じ列に置き、目盛りが帯の位置と合うようにする。数値は帯の読み上げと重なるので、読み上げには含めない */}
      <div aria-hidden="true" className="mb-2 hidden gap-x-4 px-4 text-xs text-muted-foreground md:grid md:grid-cols-[40%_1fr_5rem_1rem]">
        <span />
        <span className="flex justify-between">
          {ticks.map(t => (
            <span key={t}>{formatDuration(t)}</span>
          ))}
        </span>
      </div>
      <ol className="divide-y rounded-lg border">
        {steps.map(step => {
          const selected = step.id === selectedId;
          const kind = step.kind ? kindLabels[step.kind] : undefined;
          // 全体の長さを超える手順も、帯が枠からはみ出ないように 0〜100% に収める
          const left = Math.min(Math.max((step.start / length) * 100, 0), 99.5);
          const width = Math.max((step.duration / length) * 100, 0.5);
          return (
            <li key={step.id}>
              <button
                type="button"
                aria-expanded={step.detail ? selected : undefined}
                aria-controls={step.detail && selected ? `${detailId}-${step.id}` : undefined}
                aria-current={selected || undefined}
                onClick={() => onSelect(selected ? undefined : step.id)}
                className={cn(
                  "grid min-h-11 w-full items-center gap-x-4 gap-y-1 px-4 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  "grid-cols-[1fr_5rem_1rem] md:grid-cols-[40%_1fr_5rem_1rem]",
                  selected && "bg-secondary",
                )}
              >
                <span className="col-span-3 flex min-w-0 items-center gap-2 md:col-span-1" style={{ paddingLeft: `${depthOf(step, byId) * 1.25}rem` }}>
                  <StatusIcon status={step.status} />
                  <span className="min-w-0 truncate">{step.label}</span>
                  {/* 状態と種類、時間は、帯を見られない人にも文字で伝える */}
                  <span className="sr-only">
                    {kind && `（${kind}）`}、{statusLabels[step.status]}、開始から{formatDuration(step.start)}、{formatDuration(step.duration)}かかった
                  </span>
                </span>
                <span aria-hidden="true" className="relative block h-3 rounded-full bg-secondary/60">
                  {/* 目盛りの縦線。どの行でも同じ位置に引くので、帯の位置を行をまたいで比べられる */}
                  {[25, 50, 75].map(t => (
                    <span key={t} className="absolute inset-y-0 w-px bg-border" style={{ left: `${t}%` }} />
                  ))}
                  <span
                    className={cn(
                      "absolute inset-y-0 rounded-full",
                      barStyles[step.status],
                      step.kind === "wait" && "opacity-50",
                      step.status === "running" && "motion-safe:animate-pulse",
                    )}
                    style={{ left: `${left}%`, width: `${Math.min(width, 100 - left)}%` }}
                  />
                </span>
                {/* 時間は、右端の決まった幅の列に右揃えで置く。矢印は開ける行だけに出し、開けない行も同じ幅の空きを残す */}
                <span aria-hidden="true" className="text-right text-xs text-muted-foreground">{formatDuration(step.duration)}</span>
                <span aria-hidden="true" className="flex size-4 items-center">
                  {step.detail && <ChevronDownIcon className={cn("size-4 text-icon", selected && "rotate-180")} />}
                </span>
              </button>
              {step.detail && selected && (
                <div id={`${detailId}-${step.id}`} className="border-t bg-secondary/40 px-4 py-4 text-sm">
                  {step.detail}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
