"use client";

import { forwardRef, useImperativeHandle, useRef, type FormEvent, type ReactNode, type TextareaHTMLAttributes } from "react";
import { ArrowUpIcon, FolderIcon, GitBranchIcon, SquareIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { cn } from "../../lib/cn.js";
import { inputDisabled, inputPlaceholder, inputSurface } from "../input/inputStyle.js";
import { textareaRows, useComposerSend, useWarnUnlabeled } from "../composer/useComposerInput.js";

type NativeTextareaProps = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "value" | "defaultValue" | "onChange" | "onSubmit" | "className" | "rows"
>;

/** 入力欄の行数の範囲。未入力は1行で、入力に合わせて4行まで伸び、超えたら中をスクロールする */
const MIN_ROWS = 1;
const MAX_ROWS = 4;

export interface PromptBoxProps extends NativeTextareaProps {
  /** 入力中の指示。使う側で持つ */
  value: string;
  /** 入力のたびに、新しい指示で呼ぶ */
  onChange: (value: string) => void;
  /**
   * 送信するときに、入力中の指示で呼ぶ。空白だけのときと、生成中は呼ばない。入力欄を空にするのは使う側で行う。
   * 一度呼んだら、使う側が value か generating を変えるまで、続けて押しても呼ばない。
   * 送らなかったとき（添付のアップロード中など）は、その場で false を返す（Composer と同じ）
   */
  onSubmit: (value: string) => void | boolean | Promise<void>;
  /** 指示を送った後、エージェントが動いている間は true。送信のボタンを「停止」のボタンに替え、Enter でも送らない */
  generating?: boolean;
  /** 「停止」のボタンを押したときに呼ぶ。generating を渡すときは必ず渡す */
  onStop?: () => void;
  /** 枠の中の、入力欄の上に置く内容（添付したファイルのチップなど） */
  above?: ReactNode;
  /** 枠の足元の左に置く補助の操作（添付、モデルの選択など）。アイコンだけのボタンか、Popover の開くボタンを置く */
  actions?: ReactNode;
  /** 枠のすぐ上に置く、送信の操作全体への知らせ（送信できない理由など）。枠の下には置かない（COMPONENTS-084） */
  notice?: ReactNode;
  /** 作業しているブランチの名前。入力欄の上の行に、アイコンと並べて出す */
  branch?: string;
  /** 作業しているフォルダ（プロジェクト）の名前。入力欄の上の行に、アイコンと並べて出す */
  folder?: string;
  /**
   * 入力が空か空白だけのあいだ、送信のボタンを押せなくする。既定は false で、押せるままにして、押したときに入力欄へフォーカスを移す。
   * 押せない理由が入力欄の placeholder で伝わるときに使う。生成中の「停止」には効かない
   */
  sendDisabledWhenEmpty?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// エージェントに指示を送る入力欄。1つの枠の中に、上から添付（above）、入力欄、足元の行（左に actions、右に送信か停止）を積む。
// 送信の約束事（Enter と Shift+Enter、かな漢字の変換中、タッチの画面、二重の送信、空のとき）は Composer と同じ（useComposerInput.ts）。
// ref は入力欄（textarea）に渡す。送信を押したボタンのフォーカスは、停止に替わっても残す
export const PromptBox = forwardRef<HTMLTextAreaElement, PromptBoxProps>(function PromptBox(
  { value, onChange, onSubmit, generating = false, onStop, above, actions, notice, branch, folder, sendDisabledWhenEmpty = false, className, disabled, onKeyDown, ...props },
  ref,
) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => inputRef.current!, []);
  useWarnUnlabeled("PromptBox", props);
  const { send, handleKeyDown, coarse } = useComposerSend({ value, generating, disabled, onSubmit, inputRef });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };

  return (
    <form className={className} onSubmit={handleSubmit}>
      {/* 指示がどこで実行されるかを、入力欄の上の決まった行に出す */}
      {(branch || folder) && (
        <p className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-sm text-muted-foreground">
          {branch && (
            <span className="flex min-w-0 items-center gap-1">
              <GitBranchIcon aria-hidden="true" className="size-4 shrink-0 text-icon" />
              <span className="sr-only">ブランチ：</span>
              <span className="truncate">{branch}</span>
            </span>
          )}
          {folder && (
            <span className="flex min-w-0 items-center gap-1">
              <FolderIcon aria-hidden="true" className="size-4 shrink-0 text-icon" />
              <span className="sr-only">フォルダ：</span>
              <span className="truncate">{folder}</span>
            </span>
          )}
        </p>
      )}
      {/* 知らせの側で、枠との間（mb-2）を空ける。知らせがないときも、読み上げの領域は置いたままにする */}
      {notice}
      {/* 枠線とフォーカスの輪は、中の入力欄ではなく枠に描く（inputFrameClassName と同じ形） */}
      <div
        className={cn(
          "flex flex-col gap-2 rounded-md text-foreground",
          inputSurface,
          "has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-ring",
          "has-[textarea:disabled]:cursor-not-allowed has-[textarea:disabled]:opacity-50",
        )}
      >
        {above && <div className="px-4 pt-2">{above}</div>}
        <textarea
          ref={inputRef}
          // field-sizing に対応しないブラウザーでは、改行の数から行数を決めて伸ばす
          rows={textareaRows(value, MIN_ROWS, MAX_ROWS)}
          // 画面のキーボードの Enter キーの表示を、押したときの働きに合わせる（タッチの画面では改行）
          enterKeyHint={coarse ? "enter" : "send"}
          value={value}
          disabled={disabled}
          onChange={event => onChange(event.target.value)}
          onKeyDown={event => handleKeyDown(event, onKeyDown)}
          className={cn(
            "block max-h-[calc(4lh+1rem)] w-full resize-none overflow-y-auto field-sizing-content bg-transparent px-4 py-2 text-base leading-relaxed outline-none",
            inputDisabled,
            inputPlaceholder,
          )}
          {...props}
        />
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>
          {/* 送信と停止は、同じボタンの名前と働きを替える。押したボタンからフォーカスを外さないためである */}
          <Button
            type={generating ? "button" : "submit"}
            variant="primary"
            size="icon"
            aria-label={generating ? "停止" : "送信"}
            // 実行中は、入力を止めていても、停止だけは押せるようにする
            disabled={generating ? false : Boolean(disabled) || (sendDisabledWhenEmpty && value.trim() === "")}
            onClick={generating ? onStop : undefined}
            className="shrink-0"
          >
            {generating ? (
              <SquareIcon aria-hidden="true" className="size-4 fill-current text-primary-icon" />
            ) : (
              <ArrowUpIcon aria-hidden="true" className="size-4 text-primary-icon" />
            )}
          </Button>
        </div>
      </div>
    </form>
  );
});
