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
  /** 入力欄の id。ラベルとエラーを結び付ける */
  id: string;
  label: string;
  required?: boolean;
  /** どう直せばよいかを書いたエラー。ないときは省く */
  error?: string;
  /** Input のような入力欄を1つ渡す */
  children: ReactElement<ControlProps>;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// ラベル、入力欄、エラーを組にする。ラベルと入力欄の間はS、項目どうしの間は親の space-y-4 で離す
export function Field({ id, label, required, error, children, className }: FieldProps) {
  const errorId = `${id}-error`;
  const control = cloneElement(children, {
    id,
    // 入力欄に直に付けた値は、Field の指定がないときに残す
    required: required ?? children.props.required,
    "aria-invalid": error ? true : children.props["aria-invalid"],
    "aria-describedby": cn(children.props["aria-describedby"], error && errorId) || undefined,
  });
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id} required={required ?? children.props.required}>
        {label}
      </Label>
      {control}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </div>
  );
}
