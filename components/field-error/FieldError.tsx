import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import { CircleAlertIcon } from "lucide-react";

export interface FieldErrorProps extends Omit<HTMLAttributes<HTMLDivElement>, "id" | "children"> {
  /** 入力欄の aria-describedby から指すための id。エラーの文言の要素に付く */
  id: string;
  /** どう直せばよいかを書いたエラー。ないときは省く（読み上げの領域だけを残す） */
  children?: ReactNode;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 消えたエラーを伝える文言を、読み上げの領域に残しておく時間（ミリ秒）
const RESOLVED_MS = 3000;

// 入力のエラーは、入力欄のすぐ下に、どう直せばよいかを書く。色だけでなくアイコンでも示す。
// 外側は、エラーがないときも置いておく aria-live の領域にする。領域が後から DOM に入ると、読み上げられないことがあるためである。
// 入力欄から離れたときや入力中に出た・変わった・消えたエラーは、polite で控えめに読み上げる。
// 送信したときに出たエラーは読ませない。送信したときは、エラーのまとめ（role="alert"）と、
// 最初のエラーの入力欄へ移したフォーカス（aria-describedby）で伝わるため、二重にしない（docs/form/error-announcement.md）
export function FieldError({ id, className, children, ...props }: FieldErrorProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  // 送信してから、次にフォームのどこかで入力するまでの間は、読み上げを止める
  const [quiet, setQuiet] = useState(false);
  const [resolved, setResolved] = useState(false);
  const hasError = children !== undefined && children !== null && children !== false && children !== "";
  const hadError = useRef(hasError);
  const resolvedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const form = regionRef.current?.closest("form");
    if (!form) return;
    // キャプチャで受け、画面の onSubmit や onChange が出すエラーと同じ描画で、読み上げの止め・戻しを反映する
    const onSubmit = () => setQuiet(true);
    const onInput = () => setQuiet(false);
    form.addEventListener("submit", onSubmit, true);
    form.addEventListener("input", onInput, true);
    form.addEventListener("change", onInput, true);
    return () => {
      form.removeEventListener("submit", onSubmit, true);
      form.removeEventListener("input", onInput, true);
      form.removeEventListener("change", onInput, true);
    };
  }, []);

  useEffect(() => {
    const was = hadError.current;
    hadError.current = hasError;
    clearTimeout(resolvedTimer.current);
    // 文言が消えたことは読み上げられないため、消えたときだけ、見えない文言で直ったことを伝え、少し後に外す
    if (was && !hasError && !quiet) {
      setResolved(true);
      resolvedTimer.current = setTimeout(() => setResolved(false), RESOLVED_MS);
    } else {
      setResolved(false);
    }
    // quiet は、エラーの有無が変わったときの値だけを見る
  }, [hasError]);

  useEffect(() => () => clearTimeout(resolvedTimer.current), []);

  return (
    <div ref={regionRef} className={className} {...props} aria-live={quiet ? "off" : "polite"}>
      {hasError && (
        <p id={id} className="flex items-start gap-2 text-sm leading-relaxed text-danger-text">
          {/* アイコンは、チェックボックスの箱と同じ幅20pxの枠に入れ、左に寄せる。入力欄の下では、アイコンの左端がラベルと入力欄の左端に揃う。
              箱の下に出したときは、左端が箱の左端に、文の書き出しがラベルの書き出しに揃う */}
          <span className="flex h-lh w-5 shrink-0 items-center justify-start">
            <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
          </span>
          <span>{children}</span>
        </p>
      )}
      {resolved && <span className="sr-only">エラーが直りました。</span>}
    </div>
  );
}
