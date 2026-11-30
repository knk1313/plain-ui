import { XIcon } from "lucide-react";
import { Button, type ButtonProps } from "../button/Button.js";

export type CloseButtonSize = "md" | "sm";

export interface CloseButtonProps extends Omit<ButtonProps, "variant" | "size" | "children"> {
  /** 読み上げの名前。省いたときは「閉じる」。何を閉じるかを言い分けたいときだけ渡す（例：「通知を閉じる」） */
  "aria-label"?: string;
  /**
   * 見た目の大きさ。省いたときは md（44px）。sm は見た目を32pxにし、押せる範囲は見えない領域で44pxに広げる。
   * 入力欄の中のように、44pxの見た目が収まらない場所にだけ使う
   */
  size?: CloseButtonSize;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// ダイアログ、バナー、トーストに置く「閉じる」のアイコンだけのボタン。
// Button の ghost・icon（押せる範囲44px）に XIcon を入れ、名前を既定で「閉じる」にする
// （docs/components/close-button.md の「閉じるボタン」）。onClick などの button の標準の属性は、そのまま Button に渡す
export function CloseButton({ "aria-label": label = "閉じる", size = "md", ...props }: CloseButtonProps) {
  return (
    <Button variant="ghost" size={size === "sm" ? "icon-sm" : "icon"} aria-label={label} {...props}>
      <XIcon aria-hidden="true" className="size-4" />
    </Button>
  );
}
