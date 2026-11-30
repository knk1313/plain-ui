import { XIcon } from "lucide-react";
import { Button, type ButtonProps } from "../button/Button.js";

export interface CloseButtonProps extends Omit<ButtonProps, "variant" | "size" | "children"> {
  /** 読み上げの名前。省いたときは「閉じる」。何を閉じるかを言い分けたいときだけ渡す（例：「通知を閉じる」） */
  "aria-label"?: string;
  /** 外側の配置（余白と幅）だけに使う。部品の見た目は上書きしない */
  className?: string;
}

// ダイアログ、バナー、トーストに置く「閉じる」のアイコンだけのボタン。
// Button の ghost・icon（押せる範囲44px）に XIcon を入れ、名前を既定で「閉じる」にする
// （docs/components.md の「閉じるボタン」）。onClick などの button の標準の属性は、そのまま Button に渡す
export function CloseButton({ "aria-label": label = "閉じる", ...props }: CloseButtonProps) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} {...props}>
      <XIcon aria-hidden="true" className="size-4" />
    </Button>
  );
}
