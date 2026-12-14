"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { BellIcon } from "lucide-react";
import { Badge } from "../badge/Badge.js";
import { Button } from "../button/Button.js";
import { EmptyState } from "../empty-state/EmptyState.js";
import { Notification } from "../notification/Notification.js";
import { Popover } from "../popover/Popover.js";

export interface NotificationCenterItem {
  /** 通知を見分ける値。一覧の key と、onOpen で開いた通知を知るのに使う */
  id: string;
  /** 通知の題。何が起きたかを、です・ます調で句点を付けた1文で書く */
  title: ReactNode;
  /** 本文。題で伝わらない詳しいことだけを書く。省くと出さない */
  body?: ReactNode;
  /** 通知が届いた時刻 */
  time: Date;
  /** 未読か。省いたときは既読 */
  unread?: boolean;
  /** 通知を押したときに開く先 */
  href?: string;
  /** 通知の中の操作（Button の size="sm" を2つまで） */
  actions?: ReactNode;
}

export interface NotificationCenterProps {
  /** 並べる通知。新しい順に渡す。未読と既読の状態は使う側が持ち、既読にしたら unread を false にして渡し直す */
  notifications: NotificationCenterItem[];
  /** 今からの時間を数える基準の時刻。全部の通知に同じ値を渡す。省くとブラウザで描いた時点の時刻 */
  now?: Date;
  /**
   * 通知を押して開いたときに呼ぶ。その通知を既読にする処理や、ルーターで画面を移すとき（event.preventDefault() してから移す）に使う。
   * 呼んだ後に、パネルを閉じる
   */
  onOpen?: (notification: NotificationCenterItem, event: MouseEvent<HTMLAnchorElement>) => void;
  /** 「すべて既読にする」を押したときに呼ぶ。すべての通知の unread を false にして渡し直す */
  onMarkAllAsRead: () => void;
  /** 開くボタンの外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 開くボタンに数で出す未読の件数の上限。超えたら「99+」と出し、読み上げでは正確な件数を読む
const MAX_VISIBLE_COUNT = 99;

// 通知（Notification）を Popover の中に並べる通知センター。開くボタンはベルのアイコンだけのボタンにし、名前「通知」はツールチップで見せる。
// 開くボタンに未読の件数を数と読み上げで示し、
// パネルの上に見出しと「すべて既読にする」を、その下に通知を区切り線で区切って並べる。
// 通知と既読の状態は使う側が持つ。部品は開いたり押したりしたことを知らせるだけで、自分では既読にしない
export function NotificationCenter({ notifications, now, onOpen, onMarkAllAsRead, className }: NotificationCenterProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const unreadCount = notifications.filter(notification => notification.unread).length;

  function markAllAsRead() {
    onMarkAllAsRead();
    // 未読がなくなると、押したボタンが消え、フォーカスが行き場を失う（パネルの中の Esc キーも効かなくなる）。
    // 先にパネルの見出しへ移し、パネルの中に残す
    headingRef.current?.focus();
  }

  return (
    <Popover
      label="通知"
      icon={<BellIcon aria-hidden="true" className="size-4" />}
      size="lg"
      className={className}
      badge={
        unreadCount > 0 && (
          <Badge variant="info">
            {/* 色の面だけでなく数で示し、読み上げでは「通知、未読3件」と読む */}
            <span aria-hidden="true">{unreadCount > MAX_VISIBLE_COUNT ? `${MAX_VISIBLE_COUNT}+` : unreadCount}</span>
            <span className="sr-only">、未読{unreadCount}件</span>
          </Badge>
        )
      }
    >
      {close => (
        <>
          {/* 「すべて既読にする」が消えても行の高さを変えないように、sm のボタンの高さ（32px）を最小にする */}
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 ref={headingRef} tabIndex={-1} className="text-sm font-semibold outline-none">
              通知
            </h2>
            {/* 未読がないときは、押しても何も変わらないので出さない（docs/interaction/permissions.md の INTERACTION-021） */}
            {unreadCount > 0 && (
              <Button size="sm" variant="ghost" onClick={markAllAsRead}>
                すべて既読にする
              </Button>
            )}
          </div>
          {notifications.length === 0 ? (
            <EmptyState message="まだ通知はありません。" className="py-8" />
          ) : (
            // Popover の内側の余白（p-4）を打ち消し、区切り線をパネルの端から端まで引く。
            // 通知が多いときは、ここだけを縦にスクロールし、見出しと「すべて既読にする」を残す
            // lint-ignore SPACING-003 ずれの補正ではなく、一覧と区切り線を Popover の内側の余白の外（パネルの端）まで広げる（docs/spacing/scale.md の例外）
            <ul className="-mx-4 -mb-4 mt-2 max-h-96 divide-y overflow-y-auto border-t">
              {notifications.map(notification => (
                <li key={notification.id}>
                  <Notification
                    title={notification.title}
                    time={notification.time}
                    now={now}
                    unread={notification.unread}
                    href={notification.href}
                    actions={notification.actions}
                    onOpen={event => {
                      onOpen?.(notification, event);
                      close();
                    }}
                  >
                    {notification.body}
                  </Notification>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Popover>
  );
}
