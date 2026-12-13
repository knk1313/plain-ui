"use client";

import { useState } from "react";
import { UserRoundIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps {
  /** 人の名前。画像の代替テキストと、頭文字の元になる */
  name: string;
  /** 画像のURL。省いたときと読み込めないときは、名前の頭文字を出す */
  src?: string;
  /** 大きさ：sm 24px、md 32px、lg 40px。省いたときは md */
  size?: AvatarSize;
  /** 隣に名前の文字があるときに true にする。名前を二度読み上げないように、アバターを読み上げから外す */
  decorative?: boolean;
  /** 外側の配置（余白）だけに使う。大きさ、色、角の丸みは上書きしない */
  className?: string;
}

// Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く
const sizes: Record<AvatarSize, string> = {
  sm: "size-6 text-xs",
  md: "size-8 text-sm",
  lg: "size-10 text-base",
};

const iconSizes: Record<AvatarSize, string> = {
  sm: "size-4",
  md: "size-4",
  lg: "size-5",
};

// 漢字、ひらがな、カタカナで始まる名前は、日本語の名前として扱う
const japanese = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

// 名前から頭文字を取る。
// 日本語の名前は、先頭の1文字（姓の1文字目。「山田 太郎」なら「山」）にする。漢字を2文字並べると、24pxの丸に収まらない。
// それ以外の名前は、空白で分けた最初の語と最後の語の1文字目を大文字にして、2文字までにする（「Taro Yamada」なら「TY」）。
// 空白だけの名前は、空の文字列を返す
function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = Array.from(words[0])[0];
  if (japanese.test(first)) return first;
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : "";
  return (first + last).toUpperCase();
}

// 人を示す丸い画像。画像がないときと読み込めないときは、muted の面に名前の頭文字を出す
export function Avatar({ name, src, size = "md", decorative = false, className }: AvatarProps) {
  // 読み込めなかった src を覚えておき、src が変わったら、もう一度画像を試す
  const [failedSrc, setFailedSrc] = useState<string | undefined>(undefined);
  const showImage = Boolean(src) && failedSrc !== src;
  const initials = getInitials(name);
  const label = name.trim();

  return (
    <span
      // 頭文字のときは、丸の全体を1つの画像として名前で読み上げる。画像のときは img の alt で読み上げる
      role={!showImage && !decorative && label ? "img" : undefined}
      aria-label={!showImage && !decorative && label ? label : undefined}
      aria-hidden={decorative ? "true" : undefined}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-muted leading-none text-muted-foreground",
        sizes[size],
        className,
      )}
    >
      {showImage ? (
        <img src={src} alt={decorative ? "" : label} onError={() => setFailedSrc(src)} className="size-full object-cover" />
      ) : initials ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <UserRoundIcon aria-hidden="true" className={cn("text-icon", iconSizes[size])} />
      )}
    </span>
  );
}
