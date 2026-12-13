"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent, type FieldsetHTMLAttributes } from "react";
import { FileIcon, XIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { FieldError } from "../field-error/FieldError.js";
import { Progress } from "../progress/Progress.js";
import { Spinner } from "../spinner/Spinner.js";
import { cn } from "../../lib/cn.js";
import { formatFileSize } from "./fileSize.js";

/** 選んだファイルの一覧の1件 */
export interface FileUploadItem {
  /** 一覧の中で重ならない値。部品がファイルを足すときに付ける。名前が同じファイルも見分けられる */
  id: string;
  /** 選んだファイル。送るときは、使う側で FormData などに入れる */
  file: File;
  /** 送っている間は true。progress を渡さなければ、スピナーと「アップロード中」を出す */
  uploading?: boolean;
  /** 送った割合（0〜100）。uploading の間に渡すと、スピナーの代わりに Progress の棒を出す */
  progress?: number;
  /** そのファイルのエラー（送れなかったなど）。次に取れる行動を書く。渡している間は、送っている間の表示より優先する */
  error?: string;
}

// 受け付ける種類を絞るときは、accept と acceptLabel を必ず両方渡す。片方だけを型で防ぐ
type AcceptProps =
  | {
      /** 受け付ける種類。input の accept と同じ書き方（".pdf,.png"、"image/*"、"application/pdf"）。ドラッグして落としたファイルも、同じ条件で確かめる */
      accept: string;
      /** エラーの文言に入れる、種類の言い方。「PDFかPNG」のように書く（「PDFかPNGのファイルを選択してください。」になる） */
      acceptLabel: string;
    }
  | { accept?: undefined; acceptLabel?: undefined };

export type FileUploadProps = Omit<FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange" | "children" | "disabled" | "defaultValue"> &
  AcceptProps & {
    /** 項目の名前。`<legend>` に書く（例：「添付ファイル」） */
    legend: string;
    /** 選んだファイルの一覧。部品はファイルを持たず、使う側が持つ */
    value: FileUploadItem[];
    /** ファイルを足したときと、取り消したときに、次の一覧で呼ぶ */
    onChange: (value: FileUploadItem[]) => void;
    /** 1個のファイルの大きさの上限（バイト）。超えたファイルは足さず、エラーを出す */
    maxSize?: number;
    /** ファイルの数の上限。1のときは1個だけ選べ、選び直すと入れ替わる。超えるときは足さず、エラーを出す */
    maxFiles?: number;
    /** 必須の項目。`<legend>` の後ろに「必須」と書く。確かめるのは使う側 */
    required?: boolean;
    /**
     * 押せなくする。ファイルを選ぶボタンと取り消すボタンを aria-disabled にし（フォーカスは止まる）、落としたファイルも足さない。
     * 押せない理由を description に書く（docs/interaction/states.md の押せない状態）
     */
    disabled?: boolean;
    /** 使う側が確かめたエラー（「ファイルを添付してください。」など）。ないときは省く */
    error?: string;
    /** 受け付ける種類、大きさ、数のような、選ぶ前に知っておくことを書いた補足の説明 */
    description?: string;
    /** 外側の配置（余白と幅）だけに使う */
    className?: string;
  };

// 受け付ける種類に合うか。拡張子（".pdf"）は名前の末尾で、"image/*" は種類の前半で、それ以外は種類そのもので比べる
function matchesAccept(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map(token => token.trim().toLowerCase())
    .filter(Boolean)
    .some(token => {
      if (token.startsWith(".")) return name.endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
}

// エラーの文言に入れるファイルの名前。利用者が付けた名前なので、かぎ括弧で1組だけ囲む（docs/writing.md）
function namesOf(files: File[]): string {
  return files.length === 1 ? `「${files[0].name}」` : `「${files[0].name}」ほか${files.length - 1}個`;
}

// ファイルを選ぶボタンを必ず置き、ドラッグして落とす操作は、その上に足す（docs/a11y.md の A11Y-003 と同じ考え方）。
// ファイルを選ぶ窓はネイティブの <input type="file"> に任せ、見えない input をボタンから開く。
// 部品は送る処理を持たない。選んだファイルを onChange で渡し、送っている間と失敗は、一覧の各件に使う側から渡す
export function FileUpload({
  legend,
  value,
  onChange,
  accept,
  acceptLabel,
  maxSize,
  maxFiles,
  required,
  disabled = false,
  error,
  description,
  className,
  "aria-describedby": describedBy,
  ...props
}: FileUploadProps) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const descriptionId = `${baseId}-description`;
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  // 子の要素の上を通るたびに dragenter と dragleave が来るので、数えて、外に出たときだけ戻す
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  // 種類、大きさ、数で足さなかったファイルのエラー。足さなかったファイルは使う側に渡らないので、部品の中で持つ
  const [rejections, setRejections] = useState<string[]>([]);
  // 足したこと、取り消したことを読み上げる文言（docs/a11y.md の A11Y-011）
  const [status, setStatus] = useState("");
  // 取り消した後にフォーカスを移す先。一覧を描き直した後に移す（docs/a11y.md の A11Y-006）
  const focusAfter = useRef<string | null>(null);

  useEffect(() => {
    const target = focusAfter.current;
    if (target === null) return;
    focusAfter.current = null;
    const buttons = fieldsetRef.current?.querySelectorAll<HTMLButtonElement>("[data-file-upload-target]") ?? [];
    for (const button of buttons) {
      if (button.dataset.fileUploadTarget === target) {
        button.focus();
        return;
      }
    }
  }, [value]);

  const single = maxFiles === 1;

  const addFiles = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const accepted: File[] = [];
    const wrongType: File[] = [];
    const tooLarge: File[] = [];
    for (const file of files) {
      if (accept !== undefined && !matchesAccept(file, accept)) wrongType.push(file);
      else if (maxSize !== undefined && file.size > maxSize) tooLarge.push(file);
      else accepted.push(file);
    }

    const messages: string[] = [];
    if (wrongType.length > 0) messages.push(`${namesOf(wrongType)}は追加できませんでした。${acceptLabel}のファイルを選択してください。`);
    if (tooLarge.length > 0 && maxSize !== undefined) {
      messages.push(`${namesOf(tooLarge)}は追加できませんでした。${formatFileSize(maxSize)}以下のファイルを選択してください。`);
    }

    const toItem = (file: File): FileUploadItem => ({ id: `${baseId}-${nextId.current++}`, file });
    let next: FileUploadItem[] | undefined;
    if (accepted.length > 0) {
      if (single) {
        // 1個だけのときは、選び直すと入れ替える
        if (accepted.length === 1) next = [toItem(accepted[0])];
        else messages.push("ファイルは1個だけ添付できます。1個を選択してください。");
      } else if (maxFiles !== undefined && value.length + accepted.length > maxFiles) {
        // 一部だけを黙って足すと、どれが足されたか分からないので、まとめて足さない
        const rest = maxFiles - value.length;
        messages.push(
          rest > 0
            ? `ファイルは${maxFiles}個まで添付できます。あと${rest}個まで選択してください。`
            : `ファイルは${maxFiles}個まで添付できます。追加するには、選んだファイルを取り消してください。`,
        );
      } else {
        next = [...value, ...accepted.map(toItem)];
      }
    }

    setRejections(messages);
    if (next) {
      const added = next.filter(item => !value.includes(item)).length;
      setStatus(`${added}個のファイルを追加しました。`);
      onChange(next);
    }
  };

  const remove = (index: number) => {
    if (disabled) return;
    const item = value[index];
    // 次の件、なければ前の件の取り消すボタンへ。どちらもなければ、ファイルを選ぶボタンへ移す
    focusAfter.current = value[index + 1]?.id ?? value[index - 1]?.id ?? "select";
    setRejections([]);
    setStatus(`「${item.file.name}」の選択を取り消しました。`);
    onChange(value.filter((_, i) => i !== index));
  };

  const onInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    // 同じファイルをもう一度選んでも change が来るように、input は空に戻す。ファイルは value で持つ
    event.target.value = "";
  };

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");
  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    // 押せない間は、落とせる場所に見せない
    if (disabled) return;
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    // 既定の振る舞い（ブラウザがファイルを開く）を止め、落とせる場所にする。
    // 押せない間も既定の振る舞いは止め、落とせないこと（none）をカーソルで示す
    event.preventDefault();
    event.dataTransfer.dropEffect = disabled ? "none" : "copy";
  };
  const onDragLeave = () => {
    dragDepth.current = Math.max(dragDepth.current - 1, 0);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const errors = [...rejections, ...(error ? [error] : [])];
  const hasError = errors.length > 0;

  return (
    // disabled の属性は付けない。付けると中のボタンのフォーカスが止まらず、押せない理由も読まれない（docs/interaction/states.md）
    <fieldset
      ref={fieldsetRef}
      className={cn("min-w-0", className)}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      {...props}
    >
      <legend className="mb-2 text-sm font-medium leading-tight text-foreground">
        {legend}
        {required && <span className="font-normal text-muted-foreground">（必須）</span>}
      </legend>
      {/* ドラッグして落とす場所。指で操る端末ではドラッグできないので、枠と案内を出さず、ボタンだけを見せる */}
      <div
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center pointer-coarse:items-start pointer-coarse:border-0 pointer-coarse:p-0",
          dragging ? "border-primary bg-secondary" : "border-input",
          // 押せない間は、枠と案内を薄くし、カーソルを禁止の形にする。ボタンは Button が薄くする
          disabled && "cursor-not-allowed border-input/50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={accept}
          multiple={!single}
          onChange={onInputChange}
        />
        <Button
          data-file-upload-target="select"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          // エラー、補足の説明の順に指す（Field と同じ）。エラーを消したら、エラーの id だけを外す
          aria-describedby={cn(hasError && errorId, description && descriptionId) || undefined}
        >
          ファイルを選択する
        </Button>
        <p className={cn("text-sm leading-relaxed text-muted-foreground pointer-coarse:hidden", disabled && "opacity-50")}>
          ここにドラッグしても追加できます。
        </p>
      </div>
      {/* エラーがないときも、読み上げの領域として置いておく。種類、大きさ、数のエラーは1つずつ行を分ける */}
      <FieldError id={errorId} className="*:mt-2">
        {hasError &&
          errors.map(message => (
            <span key={message} className="block">
              {message}
            </span>
          ))}
      </FieldError>
      {description && (
        <p id={descriptionId} className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {value.length > 0 && (
        <ul aria-label="選んだファイル" className="mt-4 divide-y rounded-lg border">
          {value.map((item, index) => (
            <FileUploadRow key={item.id} item={item} disabled={disabled} onRemove={() => remove(index)} />
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">
        {status}
      </span>
    </fieldset>
  );
}

interface FileUploadRowProps {
  item: FileUploadItem;
  disabled: boolean;
  onRemove: () => void;
}

// 一覧の1行。名前と大きさの行を44pxにし、取り消すボタン（44px）と中央をそろえる。
// 送っている間とエラーは、名前の行の下に出す
function FileUploadRow({ item, disabled, onRemove }: FileUploadRowProps) {
  const { id, file, uploading, progress, error } = item;
  const errorId = `${id}-error`;
  return (
    <li className="flex items-start gap-2 pl-4">
      <div className="min-w-0 flex-1">
        <div className="flex min-h-11 items-center gap-2 text-sm">
          <FileIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate text-foreground">{file.name}</span>
          <span className="shrink-0 tabular-nums text-muted-foreground">{formatFileSize(file.size)}</span>
        </div>
        {!error && uploading && (
          <div className="pb-4">
            {progress !== undefined ? (
              <Progress value={progress} showValue aria-label={`「${file.name}」のアップロード`} />
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner />
                <span>アップロード中</span>
              </p>
            )}
          </div>
        )}
        {/* 送れなかったことは、後から出るので、読み上げの領域をいつも置いておく */}
        <FieldError id={errorId} className="*:pb-2">
          {error}
        </FieldError>
      </div>
      <Button
        variant="ghost"
        size="icon"
        data-file-upload-target={id}
        aria-label={`「${file.name}」の選択を取り消す`}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" className="size-4" />
      </Button>
    </li>
  );
}
