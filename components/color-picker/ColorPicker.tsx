import { useId, type FieldsetHTMLAttributes } from "react";
import { CheckIcon } from "lucide-react";
import { cn } from "../../lib/cn.js";

/** アクセントの色。tokens.json の accent の色と、既定の白黒（mono）。ルート要素の data-accent に渡す値 */
export type AccentColor = "mono" | "blue" | "purple" | "green" | "red" | "orange";

/** 選べるアクセントの色と、画面に出す名前。並びは docs/color/foundation.md の「アクセント」の表と同じ */
export const accentColors: readonly { value: AccentColor; label: string }[] = [
  { value: "mono", label: "白黒" },
  { value: "blue", label: "ブルー" },
  { value: "purple", label: "パープル" },
  { value: "green", label: "グリーン" },
  { value: "red", label: "レッド" },
  { value: "orange", label: "オレンジ" },
];

export interface ColorPickerProps extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue" | "children"> {
  /** 色の並びの名前（「アクセントの色」）。`<legend>` に書く */
  legend: string;
  /** 選択中の色。使う側で持つ */
  value: AccentColor;
  /** 色を選んだとき（押したとき、矢印キーで移ったとき）に、その色で呼ぶ */
  onChange: (value: AccentColor) => void;
  /** フォームで送るときの名前。省いたときは、部品が重ならない名前を付ける */
  name?: string;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// アクセントの色を、丸の見本で並べて1つ選ぶ。自由な色は選ばせない（docs/components/color-picker.md）。
// ネイティブの <input type="radio"> で作り、矢印キーでの移動と選択、Tab キーで止まるのが選択中の色だけになることは、ブラウザーに任せる。
// 見本の丸には、その色の data-accent を付けて bg-primary で塗る。ルートで選んだ色によらず、色ごとの primary が tokens.css から出る
export function ColorPicker({ legend, value, onChange, name, className, ...props }: ColorPickerProps) {
  const fallbackName = useId();
  return (
    <fieldset className={cn("min-w-0", className)} {...props}>
      <legend className="mb-2 text-sm font-medium leading-tight text-foreground">{legend}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {accentColors.map(color => (
          // 丸と色の名前を label で包み、名前の文字まで押せる範囲にする。選んだ色は、丸の外の輪と印と、名前の文字の色で示し、色だけに頼らない
          <label key={color.value} className="flex min-w-11 cursor-pointer flex-col items-center gap-1 text-sm leading-tight">
            <span className="relative flex size-11 items-center justify-center rounded-full border-2 border-transparent has-checked:border-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring">
              <input
                type="radio"
                name={name ?? fallbackName}
                value={color.value}
                checked={value === color.value}
                onChange={() => onChange(color.value)}
                className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full outline-none"
              />
              {/* 見本の丸。data-accent はこの要素だけに付け、外の輪とフォーカスの輪の色（foreground、ring）は変えない */}
              <span
                aria-hidden="true"
                data-accent={color.value}
                className="pointer-events-none flex size-8 items-center justify-center rounded-full bg-primary"
              >
                {value === color.value && <CheckIcon aria-hidden="true" className="size-4 text-primary-icon" />}
              </span>
            </span>
            {/* 横に並ぶので、選んだ名前を太くしない（docs/interaction/states.md の INTERACTION-015）。文字の色だけを変える */}
            <span className={value === color.value ? "text-foreground" : "text-muted-foreground"}>{color.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
