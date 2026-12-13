"use client";

import { createContext, useContext, useId, type FieldsetHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { FieldError } from "../field-error/FieldError.js";
import { cn } from "../../lib/cn.js";
import { inputFocus, inputInvalid, inputSurface } from "../input/inputStyle.js";

interface RadioGroupContextValue {
  name: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  invalid: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps extends Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "defaultValue"> {
  /** グループの名前。`<legend>` に書き、読み上げで何の選択かを伝える */
  legend: string;
  /** 送信するときの名前。子の Radio に配る */
  name: string;
  /** 選択中の Radio の value。渡すと、選択を使う側で持つ */
  value?: string;
  /** 選択を使う側で持たないときの、初めの選択 */
  defaultValue?: string;
  /** Radio を選んだときに、その value で呼ぶ */
  onChange?: (value: string) => void;
  /** 必須の項目。`<legend>` の後ろに「必須」と書き、Radio に required を付ける */
  required?: boolean;
  /** どう直せばよいかを書いたエラー。ないときは省く */
  error?: string;
  /** Radio を並べる */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// fieldset と legend でグループに名前を付け、name と選択を子の Radio に配る。
// 矢印キーでの移動はネイティブの振る舞いに任せる
export function RadioGroup({
  legend,
  name,
  value,
  defaultValue,
  onChange,
  required,
  error,
  children,
  className,
  "aria-describedby": describedBy,
  ...props
}: RadioGroupProps) {
  const errorId = useId();
  return (
    <fieldset
      className={cn("min-w-0", className)}
      // エラーを出している間だけ、グループからエラーを指す（docs/form/error-announcement.md）
      aria-describedby={cn(describedBy, error && errorId) || undefined}
      {...props}
    >
      <legend className="mb-2 text-sm font-medium leading-tight text-foreground">
        {legend}
        {required && <span className="font-normal text-muted-foreground">（必須）</span>}
      </legend>
      <RadioGroupContext.Provider value={{ name, value, defaultValue, onChange, required, invalid: Boolean(error) }}>
        <div>{children}</div>
      </RadioGroupContext.Provider>
      {/* エラーがないときも、読み上げの領域として置いておく（Field と同じ。docs/components/field.md）。
          空の領域に高さが出ないよう、余白は中の文言に付ける */}
      <FieldError id={errorId} className="*:mt-2">
        {error}
      </FieldError>
    </fieldset>
  );
}

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "name" | "value" | "children"> {
  /** 送信する値。グループの中で重ならない文字列にする */
  value: string;
  /** 選択肢の文言 */
  children: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// ネイティブの <input type="radio"> の見た目だけを描き直す。
// label で丸と文言を包み、行の全体を押せる範囲にして、高さを44px以上にする
export function Radio({ value, children, className, onChange, ...props }: RadioProps) {
  const group = useContext(RadioGroupContext);
  const controlled = group?.value !== undefined;
  return (
    <label
      className={cn(
        "flex min-h-11 w-fit min-w-11 cursor-pointer items-center text-sm leading-tight text-foreground has-disabled:cursor-not-allowed has-disabled:opacity-50",
        className,
      )}
    >
      {/* 選択肢の文が折り返しても、丸を文の1行目に揃える（docs/layout/alignment.md の並びの揃え）。1行のときは、44pxの行の中央に来る */}
      <span className="flex items-start gap-2">
        <span className="flex h-lh shrink-0 items-center">
          <span className="relative flex size-5 shrink-0">
            <input
              type="radio"
              name={group?.name}
              value={value}
              required={group?.required}
              aria-invalid={group?.invalid || undefined}
              checked={controlled ? group?.value === value : undefined}
              defaultChecked={!controlled && group?.defaultValue !== undefined ? group.defaultValue === value : undefined}
              onChange={e => {
                group?.onChange?.(value);
                onChange?.(e);
              }}
              // 枠線、フォーカス、エラーは入力欄と同じ（inputStyle.ts）。無効のときは label の側で薄くするので、ここではカーソルだけを変える
              className={cn(
                "peer size-5 cursor-pointer appearance-none rounded-full checked:border-primary checked:bg-primary disabled:cursor-not-allowed",
                inputSurface,
                inputFocus,
                inputInvalid,
              )}
              {...props}
            />
            {/* 選択の印。primary の面の上に、primary-icon の点を描く（docs/color.md の比の組み合わせ）。input には ::before を描けないため、隣の要素で描く */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto size-2 rounded-full bg-primary-icon opacity-0 peer-checked:opacity-100"
            />
          </span>
        </span>
        <span>{children}</span>
      </span>
    </label>
  );
}
