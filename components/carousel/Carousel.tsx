"use client";

import { Children, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";
import { Button } from "../button/Button.js";

export interface CarouselProps {
  /** カルーセルの名前（「おすすめのテンプレート」）。見える見出しがあれば aria-labelledby で結ぶ */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  /** スライドを並べる。子の1つが1枚のスライドになる */
  children: ReactNode;
  /**
   * true にすると、interval ごとに次のスライドへ自動で送る。省いたときは false で、自動では送らない。
   * 自動で送るときは、止めるボタンを置く。動きを減らす設定の利用者には、止めた状態から始める
   */
  autoPlay?: boolean;
  /** 自動で送る間隔（ミリ秒）。省いたときは 5000。5000 より短い値は 5000 にする */
  interval?: number;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 自動で送る間隔の下限。文字を読み終える前に替わらないようにする
const MIN_INTERVAL = 5000;

// 動きを減らす設定。matchMedia のないところ（サーバーでの描画、jsdom）では、減らさないとみなす
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getReducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.(REDUCED_MOTION).matches);

// カルーセル。スライドを1枚ずつ見せ、前と次のボタンと、今の位置の印をいつも置く。
// WAI-ARIA の Carousel パターンに合わせ、全体を aria-roledescription="カルーセル"、スライドを aria-roledescription="スライド" の
// グループにする。実際に自動で送っている間は読み上げの通知を止め（aria-live="off"）、止めている間と一時停止の間は替わったスライドを読む（"polite"）。
// マウスを乗せている間と、中にフォーカスがある間は、自動の送りを一時的に止める（docs/components/carousel.md）
export function Carousel({ children, autoPlay = false, interval = MIN_INTERVAL, className, ...props }: CarouselProps) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const slidesId = useId();
  const [index, setIndex] = useState(0);
  // 動きを減らす設定。ハイドレーションの間はサーバーと同じ値（false）で描き、描いた後にブラウザーの値で描き直す。
  // 初めの描画で matchMedia を読むと、サーバーで描いた HTML と食い違う
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  // 利用者が止めるボタンで決めた状態。押すまでは null で、動きを減らす設定に従う
  const [userStopped, setUserStopped] = useState<boolean | null>(null);
  const stopped = userStopped ?? reducedMotion;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const unlabeled = !props["aria-label"] && !props["aria-labelledby"];
  useEffect(() => {
    if (unlabeled) console.warn("Carousel: aria-label か aria-labelledby で、カルーセルの名前を付ける");
  }, [unlabeled]);

  // スライドが減ったときは、今の位置を最後のスライドに寄せる
  const current = count === 0 ? 0 : Math.min(index, count - 1);
  const playing = autoPlay && !stopped && count > 1;
  const moving = playing && !hovered && !focused;

  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % count), Math.max(interval, MIN_INTERVAL));
    return () => window.clearInterval(timer);
  }, [moving, interval, count]);

  // 前と次は、端で反対の端へ回る。自動で送るときと同じ並びにする
  const go = (delta: number) => setIndex((current + delta + count) % count);

  return (
    <section
      aria-roledescription="カルーセル"
      className={cn("space-y-2", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        // 中の要素どうしでフォーカスが移るときは、一時停止を続ける
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      {...props}
    >
      {/* 実際に送っている間だけ通知を止める。マウスやフォーカスで一時停止している間は、前と次のボタンで替えたスライドを読ませる */}
      <div id={slidesId} aria-live={moving ? "off" : "polite"}>
        {slides.map((slide, i) => (
          <div key={i} role="group" aria-roledescription="スライド" aria-label={`${count}枚中${i + 1}枚目`} hidden={i !== current}>
            {slide}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {/* 送るスライドが2枚以上あるときだけ置く。1枚以下では、押しても何も起きないため */}
        {autoPlay && count > 1 && (
          // 押した後も同じボタンにフォーカスを残し、名前とアイコンだけを替える（WAI-ARIA の Carousel パターン）
          <Button
            size="icon"
            variant="ghost"
            aria-label={playing ? "自動の切り替えを止める" : "自動で切り替える"}
            aria-controls={slidesId}
            onClick={() => setUserStopped(playing)}
          >
            {playing ? <PauseIcon aria-hidden="true" className="size-4" /> : <PlayIcon aria-hidden="true" className="size-4" />}
          </Button>
        )}
        {/* 今の位置。印の形（今のスライドだけ横に長い）と「2 / 5」の文字で示し、色だけに頼らない。
            読み上げでは、スライドの名前（「5枚中2枚目」）で伝えるので、ここは読ませない */}
        <div aria-hidden="true" className="flex min-w-0 flex-1 items-center justify-center gap-2">
          <span className="flex items-center gap-1">
            {slides.map((_, i) => (
              <span key={i} className={cn("h-2 rounded-full", i === current ? "w-4 bg-foreground" : "w-2 bg-border")} />
            ))}
          </span>
          <span className="text-sm tabular-nums text-muted-foreground">
            {count === 0 ? 0 : current + 1} / {count}
          </span>
        </div>
        <Button size="icon" variant="ghost" aria-label="前のスライド" aria-controls={slidesId} disabled={count < 2} onClick={() => go(-1)}>
          <ChevronLeftIcon aria-hidden="true" className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="次のスライド" aria-controls={slidesId} disabled={count < 2} onClick={() => go(1)}>
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </section>
  );
}
