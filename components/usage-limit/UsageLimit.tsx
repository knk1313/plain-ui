import { useId } from "react";
import { cn } from "../../lib/cn.js";
import { formatDate, formatTime } from "../../lib/date.js";
import { formatNumber } from "../../lib/number.js";
import { Meter } from "../meter/Meter.js";

export interface UsageLimitProps {
  /** 何の上限かを書いた名前（「今週の利用」）。メーターの名前にもなる */
  title: string;
  /** 使える残りの量 */
  remaining: number;
  /** 上限の量。省いたときは100 */
  max?: number;
  /** メーターの右に出す残りの文字（「残り 120回 / 500回」）。読み上げでもこの文字を読む。省いたときは「残り30%」のように割合を出す */
  valueText?: string;
  /** 使える量が戻る日時 */
  resetsAt: Date;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 残りが上限のこの割合より少ないと「残りわずか」、この割合以下を「少なめ」にする（docs/components/usage-limit.md）
const LOW_RATIO = 0.1;
const HIGH_RATIO = 0.3;

// AI を使える残りの量と、いつ戻るかを示す（docs/components/usage-limit.md）。
// 残りの量は Meter で示し、多いほど良い範囲として、色と文字の両方で範囲を示す（COMPONENTS-114）。
// いつ戻るかは、メーターの下に日付と時刻の文字で書き、メーターの説明（aria-describedby）として続けて読ませる
export function UsageLimit({ title, remaining, max = 100, valueText, resetsAt, className }: UsageLimitProps) {
  const titleId = useId();
  const resetId = useId();
  const top = max > 0 ? max : 1;
  const percent = Math.round((Math.min(Math.max(remaining, 0), top) / top) * 100);
  const exhausted = remaining <= 0;
  const when = `${formatDate(resetsAt)} ${formatTime(resetsAt)}`;

  return (
    <div className={cn("space-y-2", className)}>
      <p id={titleId} className="text-sm leading-tight font-medium text-foreground">
        {title}
      </p>
      <Meter
        aria-labelledby={titleId}
        aria-describedby={resetId}
        value={Math.max(remaining, 0)}
        max={top}
        low={top * LOW_RATIO}
        high={top * HIGH_RATIO}
        optimum={top}
        valueText={valueText ?? `残り${formatNumber(percent)}%`}
        levelLabels={{ good: "余裕あり", fair: "少なめ", poor: exhausted ? "上限に達した" : "残りわずか" }}
      />
      <p id={resetId} className="text-sm leading-relaxed text-muted-foreground">
        {exhausted ? `${when}に、使える量が戻ります。それまでは使えません。` : `${when}に、使える量が戻ります。`}
      </p>
    </div>
  );
}
