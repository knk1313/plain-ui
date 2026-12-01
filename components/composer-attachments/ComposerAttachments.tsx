import { useEffect, useRef, type HTMLAttributes, type RefObject } from "react";
import { CircleAlertIcon } from "lucide-react";
import { Chip } from "../chip/Chip.js";
import { Progress } from "../progress/Progress.js";
import { Spinner } from "../spinner/Spinner.js";
import { cn } from "../../lib/cn.js";

/** コンポーザーに添付したファイルの1件 */
export interface ComposerAttachment {
  /** 一覧の中で重ならない値。名前が同じファイルも見分けられる */
  id: string;
  /** チップに出すファイルの名前（「報告書.pdf」） */
  name: string;
  /** アップロードしている間は true。progress を渡さなければ、スピナーと「アップロード中」を出す */
  uploading?: boolean;
  /** アップロードした割合（0〜100）。uploading の間に渡すと、スピナーの代わりに Progress の棒を出す */
  progress?: number;
  /** その添付のエラー（アップロードできなかったなど）。次に取れる行動を書く。渡している間は、アップロード中の表示より優先する */
  error?: string;
}

export interface ComposerAttachmentsProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
  /** 添付したファイルの一覧。部品はファイルを持たず、使う側が持つ。0件のときは何も描かない */
  items: ComposerAttachment[];
  /** 外すボタンを押したときに、その添付の id で呼ぶ。一覧から消すのは使う側。アップロード中の添付も外せる（使う側でアップロードを止める） */
  onRemove: (id: string) => void;
  /** 最後の1件を外した後に、フォーカスを移す先。コンポーザーの入力欄を渡す */
  emptyFocusRef: RefObject<HTMLElement | null>;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 外した添付と、その位置。使う側が一覧から消した後に、フォーカスの移し先を決めるために覚えておく
interface PendingFocus {
  id: string;
  index: number;
}

// コンポーザーの入力欄の上に、添付したファイルを Chip で並べ、外せるようにする。
// ファイルを選ぶ操作は持たない（FileUpload やコンポーザーの添付のボタンが受け持つ）。
// 画像も、小さな見本は出さずに名前だけを出す。チップの高さ（32px）に収まる見本では中身を見分けられず、
// 名前の文字と見本の大きさをそろえるためにチップの見た目を変えることになるためである。
// アップロード中とエラーは、チップの下に文字で書く（チップの色や印だけで示さない。COMPONENTS-071）。
// 外した後のフォーカスは部品が移す：同じ位置の添付（なければ1つ前）の外すボタンへ、1件もなくなれば emptyFocusRef へ（COMPONENTS-072）
export function ComposerAttachments({ items, onRemove, emptyFocusRef, className, ...props }: ComposerAttachmentsProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const pending = useRef<PendingFocus | null>(null);

  // 使う側が一覧から消した後の描画で、フォーカスを移す。消さなかったとき（確かめて取りやめたなど）は、フォーカスを動かさない
  useEffect(() => {
    const target = pending.current;
    if (!target) return;
    pending.current = null;
    if (items.some(item => item.id === target.id)) return;
    if (items.length === 0) {
      emptyFocusRef.current?.focus();
      return;
    }
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [];
    buttons[Math.min(target.index, buttons.length - 1)]?.focus();
  }, [items, emptyFocusRef]);

  if (items.length === 0) return null;

  return (
    <ul
      ref={listRef}
      aria-label="添付ファイル"
      {...props}
      className={cn("flex flex-wrap items-start gap-2", className)}
    >
      {items.map((item, index) => (
        // 状態（アップロード中、エラー）のある添付は、1行を使う。隣の添付のチップの横に状態の文字が並び、別の添付の状態に見えるのを防ぐ（COMPONENTS-081）
        <li key={item.id} className={cn("max-w-full min-w-0", (item.uploading || item.error) && "basis-full")}>
          {/* 状態の棒の幅は、行の幅ではなく、チップ（と状態の文）の幅に合わせる */}
          <div className="flex w-fit max-w-full min-w-0 flex-col items-start">
            <Chip
              onRemove={() => {
                pending.current = { id: item.id, index };
                onRemove(item.id);
              }}
              removeLabel={`「${item.name}」の添付を外す`}
            >
              {item.name}
            </Chip>
            {/* 状態の領域は、状態がないときも置いておく（後から DOM に入った aria-live の領域は、読み上げられないことがある）。
                中身がないときは高さ0にし、中身の側の mt-1 で、チップとの間を4px空ける */}
            <div aria-live="polite" className="self-stretch">
              <AttachmentStatus item={item} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// 1件の状態。エラーを、アップロード中より優先する
function AttachmentStatus({ item }: { item: ComposerAttachment }) {
  if (item.error) {
    return (
      <p className="mt-1 flex items-start gap-1 text-sm leading-relaxed text-danger-text">
        <span className="flex h-lh shrink-0 items-center">
          <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
        </span>
        {/* 読み上げでは、どの添付のエラーかが分かるように、名前を先に読む */}
        <span>
          <span className="sr-only">「{item.name}」：</span>
          {item.error}
        </span>
      </p>
    );
  }
  if (!item.uploading) return null;
  if (item.progress !== undefined) {
    // 棒の幅は、チップの幅に合わせる。w-0 で棒の既定の幅（10em）を並びの幅に足さず、min-w-full で親の幅まで伸ばす
    return <Progress value={item.progress} aria-label={`「${item.name}」をアップロード中`} className="mt-1 w-0 min-w-full" />;
  }
  return (
    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
      <Spinner />
      <span className="text-trim">アップロード中</span>
    </p>
  );
}
