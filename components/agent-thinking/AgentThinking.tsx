import type { DetailsHTMLAttributes, ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { formatNumber } from "../../lib/number.js";
import { Spinner } from "../spinner/Spinner.js";

// 返答の前に、エージェントが考えた過程を、たたんだ形で返答の上に置く（docs/components/agent-thinking.md）。
// ネイティブの <details> と <summary> で作り、開閉、キーボード、開閉の状態の読み上げは、ブラウザーに任せる（Accordion と同じ）。
// 既定はたたんでおき、「考えた過程を見る」で開く。考えている間は、何秒考えているかを書く

// title は、ブラウザーのツールチップの属性と取り違えないように受け取らない。open は、開閉をブラウザーに任せるので受け取らない
export interface AgentThinkingProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "open" | "title" | "children"> {
  /** 考えている間は true にする。考え終わったら（返答の文が出始めたら）false にする */
  thinking: boolean;
  /** 考えた秒数。考えている間は、使う側が1秒ごとに増やして渡す */
  seconds: number;
  /** 考えた過程の文。開いたときに出す */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

/** 秒数を「12秒」「1分5秒」と書く。負の値と小数は、0以上の整数にそろえる */
function formatThinkingSeconds(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  if (minutes === 0) return `${formatNumber(rest)}秒`;
  return rest === 0 ? `${formatNumber(minutes)}分` : `${formatNumber(minutes)}分${formatNumber(rest)}秒`;
}

export function AgentThinking({ thinking, seconds, children, className, ...props }: AgentThinkingProps) {
  const duration = formatThinkingSeconds(seconds);
  return (
    <details className={cn("group", className)} {...props}>
      {/* 押せる範囲は、行の全体で高さ44px以上。ブラウザーの三角の印は消し、右のアイコンで示す（Accordion と同じ） */}
      <summary className="flex min-h-11 w-fit cursor-pointer list-none flex-wrap items-center gap-x-2 rounded-md text-sm leading-tight outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 text-muted-foreground">
          {/* 回転は、動きを減らす設定では止まる（Spinner の決まり）。止まっても「考えています」の文字で分かる */}
          {thinking && <Spinner />}
          <span className="text-trim">{thinking ? `考えています（${duration}）` : `${duration}考えました`}</span>
        </span>
        <span className="flex items-center gap-2 text-foreground">
          <span className="text-trim">考えた過程を見る</span>
          {/* 開いているときは上向きにする。動きは向きの変化だけで、動きを減らす設定では止める（docs/interaction/motion.md の「動き」） */}
          <ChevronDownIcon
            aria-hidden="true"
            className="size-4 text-icon transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
          />
        </span>
      </summary>
      {/* 考えた過程は、返答の本文と分けるため、左の線で区切り、補足の文字の色で書く */}
      <div className="mt-2 border-l pl-4 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">{children}</div>
    </details>
  );
}
