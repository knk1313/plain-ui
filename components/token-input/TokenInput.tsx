"use client";

import {
  useRef,
  useState,
  type ClipboardEvent,
  type CompositionEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
} from "react";
import { TagGroup } from "../tag-group/TagGroup.js";
import { cn } from "../../lib/cn.js";
import { isImeKey } from "../../lib/ime.js";

// トークン入力。メールアドレスやタグのような複数の値を、1つの枠の中の入力欄に入れ、チップで並べる
// （docs/components/token-input.md の「トークン入力の作り方」）。
// 入力欄の前に TagGroup を置き、チップの移動と外す操作、外した後のフォーカスは TagGroup に任せる。
// 値の確かめは使う側から関数で受け取り、エラーは Field（FieldError）に出させる

// 入力中に値を区切る文字：読点、カンマ（半角と全角）
const TYPED_SEPARATOR = /[、,，]/;
// 貼り付けで値を分ける文字：入力中の区切りに、改行とタブを足す（表計算やメールの宛先から貼ったとき）
const PASTED_SEPARATOR = /[、,，\r\n\t]/;

function split(text: string, separator: RegExp) {
  return text
    .split(new RegExp(separator.source, "g"))
    .map(part => part.trim())
    .filter(part => part !== "");
}

type NativeInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange" | "className" | "name" | "multiple"
>;

// 確かめるときは、validate と onErrorChange を必ずそろえて渡す。片方だけを型で防ぐ
type ValidateProps =
  | {
      /** 1つの値を確かめる。直し方を書いたエラーを返し、問題がなければ undefined を返す（例：メールアドレスの形） */
      validate: (text: string) => string | undefined;
      /** エラーが出た・変わった・消えたときに呼ぶ。受け取った文言を Field の error に渡す */
      onErrorChange: (error: string | undefined) => void;
    }
  | { validate?: undefined; onErrorChange?: undefined };

export type TokenInputProps = NativeInputProps &
  ValidateProps & {
    /** 入れた値。並べた順にチップを出す。同じ値は2つ入れない */
    value: readonly string[];
    /** 値を入れたとき、外したときに、新しい値の並びで呼ぶ */
    onChange: (values: string[]) => void;
    /** チップの並びの名前（「入れたメールアドレス」） */
    listLabel: string;
    /** 外すボタンの読み上げの名前。何を外すかを含める（例：value => `「${value}」を外す`） */
    removeLabel: (value: string) => string;
    /** 入力欄の種類。メールアドレスなら email にする（docs/components/input.md の COMPONENTS-019）。省いたときは text */
    type?: "text" | "email";
    /** 外側の配置（余白と幅）だけに使う */
    className?: string;
  };

export function TokenInput({
  value,
  onChange,
  listLabel,
  removeLabel,
  validate,
  onErrorChange,
  type = "text",
  required,
  disabled,
  readOnly,
  className,
  onKeyDown,
  onBlur,
  onPaste,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: TokenInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const composingRef = useRef(false);
  // 値を変えられないとき。チップの外すボタンを出さない
  const locked = Boolean(disabled || readOnly);
  // 値になる前の、入力中の文字
  const [draft, setDraft] = useState("");
  // 入れた・外したことを読み上げる文。領域は空のときも置いておく（docs/a11y.md の A11Y-011）
  const [status, setStatus] = useState("");
  // 最後に知らせたエラー。エラーが出ている間だけ、入力中にも確かめ直す（docs/form/clearing-errors.md）
  const errorRef = useRef<string | undefined>(undefined);

  function reportError(error: string | undefined) {
    if (!onErrorChange || error === errorRef.current) return;
    errorRef.current = error;
    onErrorChange(error);
  }

  // 区切った値のうち、確かめて通ったものを値に入れる。通らなかったものは入力欄に残し、最初のエラーを知らせる。
  // 入れてある値と同じ値は、もう入っているので、入れずに捨てる
  function add(parts: string[], rest: string) {
    const added: string[] = [];
    const rejected: string[] = [];
    let error: string | undefined;
    for (const part of parts) {
      if (value.includes(part) || added.includes(part)) continue;
      const message = validate?.(part);
      if (message) {
        rejected.push(part);
        error ??= message;
      } else {
        added.push(part);
      }
    }
    if (added.length > 0) {
      onChange([...value, ...added]);
      setStatus(added.length === 1 ? `「${added[0]}」を入れました` : `${added.length}件を入れました`);
    }
    setDraft([...rejected, rest].filter(text => text !== "").join(", "));
    reportError(error);
  }

  function removeValue(target: string) {
    onChange(value.filter(item => item !== target));
    setStatus(`「${target}」を外しました`);
  }

  // 入力中の文字に区切りの文字が入ったら、最後の区切りより前を値にし、後ろを入力欄に残す
  function update(text: string) {
    const match = [...text.matchAll(new RegExp(TYPED_SEPARATOR.source, "g"))].at(-1);
    if (match?.index !== undefined) {
      add(split(text.slice(0, match.index), TYPED_SEPARATOR), text.slice(match.index + 1).trimStart());
      return;
    }
    setDraft(text);
    if (errorRef.current !== undefined) {
      const parts = split(text, TYPED_SEPARATOR);
      reportError(parts.map(part => validate?.(part)).find(Boolean));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    // かな漢字の変換を確定する Enter と Backspace では、値を入れず、外さない
    if (isImeKey(event.nativeEvent) || composingRef.current) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" && draft.trim() !== "") {
      // フォームを送信せずに、入力中の文字を値にする。空のときの Enter は、ネイティブのまま送信させる
      event.preventDefault();
      add(split(draft, TYPED_SEPARATOR), "");
    } else if (event.key === "Backspace" && draft === "" && value.length > 0 && !locked) {
      event.preventDefault();
      removeValue(value[value.length - 1]!);
    } else if (event.key === "ArrowLeft" && draft === "" && value.length > 0 && !locked) {
      // 空のときだけ、末尾のチップへ移る。文字があるときは、カーソルの移動に使う
      event.preventDefault();
      const buttons = tagsRef.current?.querySelectorAll("button");
      buttons?.[buttons.length - 1]?.focus();
    }
  }

  // 入力欄から離れたら、入力中の文字を値にする。送信したときに、入れたつもりの値が落ちないようにする
  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    onBlur?.(event);
    if (draft.trim() !== "") add(split(draft, TYPED_SEPARATOR), "");
  }

  // 区切りの文字か改行を含む文字を貼り付けたら、分けてすべて値にする。含まないときは、ネイティブのまま貼り付ける
  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    onPaste?.(event);
    // 貼り付けのイベントは、readOnly の入力欄にも届く
    if (event.defaultPrevented || locked) return;
    const pasted = event.clipboardData.getData("text");
    if (!PASTED_SEPARATOR.test(pasted)) return;
    event.preventDefault();
    const input = event.currentTarget;
    const before = draft.slice(0, input.selectionStart ?? draft.length);
    const after = draft.slice(input.selectionEnd ?? draft.length);
    add(split(before + pasted + after, PASTED_SEPARATOR), "");
  }

  // 末尾のチップで右矢印キーを押したら、入力欄へ戻る。TagGroup は端でイベントを止めずに渡す（docs/components/tag-group.md）
  function handleTagsKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    inputRef.current?.focus();
  }

  const items = value.map(item => ({ key: item, label: item }));

  return (
    <div
      className={cn(
        // 枠は Input と同じ見た目にする。フォーカスの輪は、入力欄にフォーカスがあるときだけ枠に描く（チップの外すボタンは自分の輪を描く）
        "flex min-h-11 w-full flex-col rounded-md border border-input bg-background text-foreground has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50 has-[input[aria-invalid=true]]:border-danger-icon",
        className,
      )}
    >
      {/* チップは入力欄と同じ行に混ぜず、入力欄の上の行に並べる（docs/components/token-input.md）。
          TagGroup は、最後のチップを外した後に onEmpty を呼ぶため、0件のときも置いておく。中が空のときは隠す */}
      <div ref={tagsRef} onKeyDown={handleTagsKeyDown} className="px-4 pt-2 empty:hidden">
        {locked ? (
          <TagGroup aria-label={listLabel} items={items} />
        ) : (
          <TagGroup
            aria-label={listLabel}
            items={items}
            onRemove={removeValue}
            removeLabel={item => removeLabel(item.key)}
            onEmpty={() => inputRef.current?.focus()}
          />
        )}
      </div>
      <input
        ref={inputRef}
        type={type}
        value={draft}
        disabled={disabled}
        readOnly={readOnly}
        // 値が1つもないときだけ、ネイティブの required で送信を止める。値があるときに空の入力欄で止めない
        required={required ? value.length === 0 : undefined}
        aria-required={required || undefined}
        onChange={event => {
          if (composingRef.current) setDraft(event.target.value);
          else update(event.target.value);
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onPaste={handlePaste}
        onCompositionStart={(event: CompositionEvent<HTMLInputElement>) => {
          composingRef.current = true;
          onCompositionStart?.(event);
        }}
        onCompositionEnd={(event: CompositionEvent<HTMLInputElement>) => {
          composingRef.current = false;
          // 変換で確定した読点を、区切りとして扱う
          update(event.currentTarget.value);
          onCompositionEnd?.(event);
        }}
        // 入力欄の文字は、画面の密度にかかわらず text-base にする（docs/typography.md）。枠と輪は外側に描く
        className="min-w-0 flex-1 bg-transparent px-4 py-2 text-base outline-none disabled:cursor-not-allowed"
        {...props}
      />
      <span role="status" className="sr-only">
        {status}
      </span>
    </div>
  );
}
