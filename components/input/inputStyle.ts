import { cn } from "../../lib/cn.js";

// 入力欄が共有する見た目（枠線、フォーカス、無効、エラー）。クラスはここだけに書き、部品ごとに写さない（#88）。
// Button の buttonStyle と同じく、components/index.ts からは書き出さない（部品の内部で使う）

// 状態ごとのクラス。Tailwind がクラスを読み取れるように、クラス名は組み立てずにそのまま書く。
// 入力欄そのもの（input、textarea、select）に付ける。Radio のように、決まった形の箱に合わないものは、ここから必要な分を選んで付ける
/** 枠線と面 */
export const inputSurface = "border border-input bg-background";
/** フォーカスの輪。ブラウザーの既定の輪は消し、ボタンと同じ輪を描く */
export const inputFocus = "outline-none focus-visible:ring-2 focus-visible:ring-ring";
/** 無効の見た目。label の側で薄くする部品（Radio）は、ここを付けず、カーソルだけを変える */
export const inputDisabled = "disabled:cursor-not-allowed disabled:opacity-50";
/** エラー。aria-invalid を付けた間だけ、枠線を danger-icon にする */
export const inputInvalid = "aria-invalid:border-danger-icon";
/** まだ入力していないときの文字（placeholder）。Select の未選択と同じ muted-foreground にする */
export const inputPlaceholder = "placeholder:text-muted-foreground";

// 入力欄の形
// - text：1行の文字の入力欄（Input）
// - picker：右端に矢印を置く1行の入力欄（Select、Combobox）。右の余白は、矢印（right-2、size-4）との間をSだけ空ける
// - multiline：複数行の入力欄（Textarea）。高さは field-sizing: content で入力に合わせて伸ばし、max-h-60 を超えたら中をスクロールする。
//   min-h-24 は、3行と上下の余白と枠線を足した96px。複数行なので leading-relaxed にする
export type InputShape = "text" | "picker" | "multiline";

const shapes: Record<InputShape, string> = {
  text: "min-h-11 px-4 py-2",
  picker: "min-h-11 truncate py-2 pl-4 pr-8",
  multiline: "min-h-24 max-h-60 resize-y field-sizing-content px-4 py-2 leading-relaxed",
};

// 入力欄の見た目のクラスを返す。className は、部品の中で足す振る舞いのクラス（peer、appearance-none など）と、外側の配置（余白と幅）だけに使う。
// 入力欄の文字は、画面の密度にかかわらず text-base にする（docs/typography.md）
export function inputClassName(shape: InputShape, className?: string): string {
  return cn(
    "block w-full rounded-md text-base text-foreground",
    inputSurface,
    inputFocus,
    inputDisabled,
    inputInvalid,
    inputPlaceholder,
    shapes[shape],
    className,
  );
}

// 入力欄を中に持ち、前後にアイコンやボタンを並べる箱（SearchField）の見た目のクラスを返す。
// 枠線とフォーカスの輪は、中の入力欄ではなく箱に描く。状態は中の input から :has() で読む。
// 中の input には枠線と輪を付けず、inputFieldClassName を付ける
export function inputFrameClassName(className?: string): string {
  return cn(
    "flex min-h-11 w-full items-center gap-2 rounded-md text-foreground",
    inputSurface,
    "has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring",
    "has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50",
    "has-[input[aria-invalid=true]]:border-danger-icon",
    className,
  );
}

// inputFrameClassName の箱の中に置く input の見た目のクラスを返す。面と枠線は箱に任せ、残りの幅を埋める
export function inputFieldClassName(className?: string): string {
  return cn(
    "min-w-0 flex-1 self-stretch bg-transparent py-2 text-base outline-none disabled:cursor-not-allowed",
    inputPlaceholder,
    className,
  );
}
