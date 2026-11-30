import { cloneElement, type ReactElement } from "react";
import { Label } from "../label/Label.js";
import { FieldError } from "../field-error/FieldError.js";
import { cn } from "../../lib/cn.js";

interface ControlProps {
  id?: string;
  required?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

export interface FieldProps {
  /** 入力欄の id。ラベル、エラー、補足の説明を結び付ける */
  id: string;
  label: string;
  required?: boolean;
  /** どう直せばよいかを書いたエラー。ないときは省く */
  error?: string;
  /** 入力の形式や、入れなかったときの挙動のような、ラベルから分からないことを書いた補足の説明。入力欄とエラーの下に出す */
  description?: string;
  /** Input のような入力欄を1つ渡す */
  children: ReactElement<ControlProps>;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// ラベル、入力欄、エラー、補足の説明を、この順で組にする（docs/form.md）。
// ラベルと入力欄の間はS、項目どうしの間は親の space-y-4 で離す
export function Field({ id, label, required, error, description, children, className }: FieldProps) {
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const control = cloneElement(children, {
    id,
    // 入力欄に直に付けた値は、Field の指定がないときに残す
    required: required ?? children.props.required,
    "aria-invalid": error ? true : children.props["aria-invalid"],
    // エラー、補足の説明の順に指す。エラーを消したら、エラーの id だけを外す
    "aria-describedby": cn(children.props["aria-describedby"], error && errorId, description && descriptionId) || undefined,
  });
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} required={required ?? children.props.required}>
        {label}
      </Label>
      <div>
        {control}
        {/* エラーがないときも、読み上げの領域として置いておく。空の領域に高さが出ないよう、余白は中の文言に付ける */}
        <FieldError id={errorId} className="*:mt-2">
          {error}
        </FieldError>
        {description && (
          <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
