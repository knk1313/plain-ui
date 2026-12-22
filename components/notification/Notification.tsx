"use client";

import { useSyncExternalStore, type HTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { formatRelativeTime } from "../../lib/date.js";

export interface NotificationProps extends Omit<HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  /** 通知の題。何が起きたかを、トーストと同じく、です・ます調で句点を付けた1文で書く（例：山田さんが「週次の定例の議事録」を共有しました。） */
  title: ReactNode;
  /** 通知を押したときに開く先。渡すと、題をリンクにし、通知の全体を押せる範囲にする */
  href?: string;
  /**
   * 通知を押したときに呼ぶ。既読にする処理や、ルーターで画面を移すとき（event.preventDefault() してから移す）に使う。
   * href を渡したときだけ呼ばれる（href がなければ押せる要素がないため）
   */
  onOpen?: (event: MouseEvent<HTMLAnchorElement>) => void;
  /** 本文。題で伝わらない詳しいことだけを書く。省くと出さない */
  children?: ReactNode;
  /** 通知が届いた時刻。24時間以内は「3分前」、それより前は「2026年11月24日 14:05」と書く */
  time: Date;
  /**
   * 今からの時間を数える基準の時刻。省くとブラウザで描いた時点の時刻。並べる側で1つの値を渡すと、一覧の中で数え方がそろう。
   * 時刻の文字はブラウザの時差で書く。サーバーで描くときは文字を空にし、ハイドレーションの後にブラウザで書く
   */
  now?: Date;
  /** 未読か。未読の印（点）と太い題に加え、読み上げでは題の前に「未読」と読む */
  unread?: boolean;
  /** 通知の中の操作（Button を1〜2個）。通知を開くリンクの外に置き、押せる要素を入れ子にしない */
  actions?: ReactNode;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// 時刻の文字は、利用者のブラウザの時刻と時差で書く。サーバーで書くと、サーバーの時刻と時差（UTC など）の文字になり、
// ハイドレーションでブラウザの文字と食い違う。サーバーの描画とハイドレーションの最初の描画では、どちらも文字を空にしてそろえ、
// その直後にブラウザで書き直す（useSyncExternalStore は、ハイドレーションでは getServerSnapshot の値で描き、その後に getSnapshot の値で描き直す）。
// ブラウザだけで描くときは、最初から書く
const subscribeNothing = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

// 通知センターに並べる1件の通知。トースト（一時的な知らせ）と違い、消えずに残る記録として並べる。
// href を渡すと、題をリンクにし、その ::after を通知の全体に広げて、全体を押せる範囲にする。
// 操作のボタンはリンクの外（後ろの兄弟）に置き、position: relative にして、リンクの ::after より手前に描く。
// 同じ重なり順（z-index なし）の位置指定の要素は、後に書いたものが手前に来るので、z-index は付けない
export function Notification({
  title,
  children,
  time,
  now,
  unread = false,
  href,
  onOpen,
  actions,
  className,
  ...props
}: NotificationProps) {
  const canWriteTime = useSyncExternalStore(subscribeNothing, inBrowser, onServer);
  const titleContent = (
    <>
      {unread && <span className="sr-only">未読：</span>}
      {title}
    </>
  );
  return (
    <div
      className={cn(
        "relative flex gap-2 rounded-md p-4 text-card-foreground",
        // 開く先があるときは、一覧の行と同じ薄い hover にする（docs/interaction/states.md）
        href && "has-[a:hover]:bg-secondary",
        className,
      )}
      {...props}
    >
      {/* 未読の印。題の1行目（text-sm の行の高さ20px）の中央にそろえる。既読でも同じ幅をあけ、題の頭を一覧でそろえる */}
      <span aria-hidden="true" className="flex h-5 w-2 shrink-0 items-center">
        {unread && <span data-unread-dot="" className="size-2 rounded-full bg-info-solid" />}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <p className={cn("min-w-0 flex-1 text-sm break-words", unread ? "font-semibold" : "font-normal")}>
            {href ? (
              <a
                href={href}
                onClick={onOpen}
                className="outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {titleContent}
              </a>
            ) : (
              titleContent
            )}
          </p>
          <time dateTime={time.toISOString()} className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
            {canWriteTime ? formatRelativeTime(time, now ?? new Date()) : null}
          </time>
        </div>
        {children && <div className="text-sm leading-relaxed text-muted-foreground break-words">{children}</div>}
        {actions && <div className="relative flex flex-wrap gap-2 pt-2">{actions}</div>}
      </div>
    </div>
  );
}
