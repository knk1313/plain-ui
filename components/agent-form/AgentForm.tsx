"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Banner } from "../banner/Banner.js";
import { Button } from "../button/Button.js";
import { Checkbox } from "../checkbox/Checkbox.js";
import { ErrorSummary } from "../error-summary/ErrorSummary.js";
import { Field } from "../field/Field.js";
import { FieldError } from "../field-error/FieldError.js";
import { FormSection, type FormSectionLevel } from "../form-section/FormSection.js";
import { Input } from "../input/Input.js";
import { Textarea } from "../textarea/Textarea.js";

// エージェントを作るフォーム。名前、指示、使う道具を、FormSection と今の入力の部品で組む（docs/components/agent-form.md）。
// 値、必須の確かめ、エラーのまとめ、最初のエラーへのフォーカス、送信中は、この部品が持つ（QuestionForm と同じ）。
// 作った後の結果（トースト、画面の移動）と、作る処理そのものは、使う側の onSubmit が持つ

/** エージェントに使わせる道具 */
export interface AgentTool {
  /** 送る値。道具の中で重ならない文字列にする */
  value: string;
  /** 道具の名前（「ウェブ検索」） */
  label: string;
}

/** フォームの値 */
export interface AgentFormValues {
  /** エージェントの名前 */
  name: string;
  /** エージェントへの指示 */
  instructions: string;
  /** 使わせる道具の value。tools の並びの順 */
  tools: string[];
}

/** 項目ごとの、どう直せばよいかを書いたエラー */
export type AgentFormErrors = Partial<Record<keyof AgentFormValues, string>>;

export interface AgentFormProps {
  /** 選べる道具。0件なら、道具のまとまりを出さない */
  tools: AgentTool[];
  /** 最初の値。作ったエージェントを直すときに渡す */
  defaultValues?: Partial<AgentFormValues>;
  /**
   * 必須の確かめを通ったときに、値で呼ぶ。Promise が終わるまで、送信のボタンを送信中にする。
   * サーバーで見つかった、項目に結び付けられるエラーは、項目ごとのエラーを返す。送信したときのエラーと同じに出す。
   * 通信やサーバーの失敗は、例外で知らせる。フォームの上に、もう一度送信できることを書いたバナーを出す
   */
  onSubmit: (values: AgentFormValues) => Promise<AgentFormErrors | void> | AgentFormErrors | void;
  /** 送信のボタンの文言。省いたときは「エージェントを作る」。直すときは「変更を保存する」にする */
  submitLabel?: string;
  /** 送信中の文言。省いたときは「作成中」 */
  pendingLabel?: string;
  /** まとまりの見出しの階層。ページの h1 の下なら 2、ダイアログの中や h2 の節の中なら 3。省いたときは 2（COMPONENTS-047） */
  level?: FormSectionLevel;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

type TextKey = "name" | "instructions";

// 項目の並び（画面の並び）。エラーのまとめと、送信したときのフォーカスの順に使う
const ORDER: Array<keyof AgentFormValues> = ["name", "instructions", "tools"];

const LABELS: Record<keyof AgentFormValues, string> = {
  name: "名前",
  instructions: "指示",
  tools: "使わせる道具",
};

const FAILED_MESSAGE = "エージェントを作れませんでした。時間をおいてもう一度送信してください。";

// 必須の項目の案内（docs/writing/error-and-empty.md の「エラーと空の状態」）
function validate(key: keyof AgentFormValues, values: AgentFormValues): string | undefined {
  if (key === "name") return values.name.trim() ? undefined : "名前を入力してください。";
  if (key === "instructions") return values.instructions.trim() ? undefined : "指示を入力してください。";
  return undefined;
}

export function AgentForm({
  tools,
  defaultValues,
  onSubmit,
  submitLabel = "エージェントを作る",
  pendingLabel = "作成中",
  level = 2,
  className,
}: AgentFormProps) {
  const prefix = useId();
  const [values, setValues] = useState<AgentFormValues>(() => ({
    name: defaultValues?.name ?? "",
    instructions: defaultValues?.instructions ?? "",
    tools: defaultValues?.tools ?? [],
  }));
  const [errors, setErrors] = useState<AgentFormErrors>({});
  // 送信したときに作ったまとめの項目。直ったものは、描くときに外す
  const [summary, setSummary] = useState<Array<keyof AgentFormValues>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  // Enter キーでの送信も含め、送信中の2回目を、描き直しを待たずに止める（FORM-011）
  const submittingRef = useRef(false);

  const domId = (key: keyof AgentFormValues) => `${prefix}-${key}`;

  // エラーの出ている項目だけ、値を変えたときにも確かめ直し、直ったらすぐに消す（FORM-001、FORM-002）
  const changeText = (key: TextKey, value: string) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (errors[key]) setErrors(current => ({ ...current, [key]: validate(key, next) }));
  };

  // 項目から離れたときに、その項目を確かめる。確かめて通っても、出ているエラーは消さない。
  // サーバーが返したエラー（同じ名前がある、など）は、ここでは確かめられず、値を変えるまで直っていないためである（消すのは changeText）
  const leave = (key: TextKey) => () => {
    const error = validate(key, values);
    if (error) setErrors(current => ({ ...current, [key]: error }));
  };

  const toggleTool = (value: string, checked: boolean) => {
    // 道具の並びは、tools の並びの順にそろえる
    const selected = checked ? [...values.tools, value] : values.tools.filter(v => v !== value);
    setValues({ ...values, tools: tools.map(tool => tool.value).filter(v => selected.includes(v)) });
    if (errors.tools) setErrors(current => ({ ...current, tools: undefined }));
  };

  // 送信したときのエラーを出す。画面の並びで最初のエラーの項目へフォーカスを移し、2つ以上ならまとめを出す（docs/form/submit-errors.md）
  const showSubmitErrors = (found: AgentFormErrors) => {
    const keys = ORDER.filter(key => found[key]);
    setErrors(found);
    setSummary(keys.length >= 2 ? keys : []);
    if (keys.length > 0) document.getElementById(domId(keys[0]))?.focus();
    return keys.length > 0;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setFailed(false);
    const found: AgentFormErrors = {};
    for (const key of ORDER) {
      const error = validate(key, values);
      if (error) found[key] = error;
    }
    if (showSubmitErrors(found)) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const serverErrors = await onSubmit(values);
      if (serverErrors) showSubmitErrors(serverErrors);
    } catch {
      setFailed(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // まとめには、まだ直っていない項目だけを残し、件数を合わせる。すべて直ったら消す
  const summaryItems = summary.filter(key => errors[key]).map(key => ({ id: domId(key), label: LABELS[key], message: errors[key]! }));
  const toolsErrorId = `${domId("tools")}-error`;

  return (
    // ブラウザの入力の検査は使わない。吹き出しが先に出て、各項目のエラーもまとめも出なくなる
    <form noValidate onSubmit={submit} className={className}>
      <div className="space-y-8">
        {(failed || summaryItems.length > 0) && (
          <div className="space-y-4">
            {failed && <Banner variant="danger">{FAILED_MESSAGE}</Banner>}
            <ErrorSummary items={summaryItems} />
          </div>
        )}
        <FormSection title="基本の情報" level={level}>
          <Field id={domId("name")} label={LABELS.name} required error={errors.name} description="エージェントの一覧と、チャットの相手の名前に出ます。">
            <Input value={values.name} autoComplete="off" onChange={event => changeText("name", event.target.value)} onBlur={leave("name")} />
          </Field>
          <Field
            id={domId("instructions")}
            label={LABELS.instructions}
            required
            error={errors.instructions}
            description="役割、答え方、してはいけないことを書いてください。"
          >
            <Textarea value={values.instructions} onChange={event => changeText("instructions", event.target.value)} onBlur={leave("instructions")} />
          </Field>
        </FormSection>
        {tools.length > 0 && (
          <FormSection title="道具" level={level}>
            {/* 道具は、送信のボタンを押すまで反映しない選択なので、チェックボックスにする（docs/components.md の「操作と入力」）。
                QuestionForm の複数選ぶ質問と同じく、fieldset と legend で名前を付け、エラーはグループから指す */}
            <fieldset className="min-w-0" aria-describedby={errors.tools ? toolsErrorId : undefined}>
              <legend className="mb-2 text-sm leading-tight font-medium text-foreground">{LABELS.tools}</legend>
              <div>
                {tools.map((tool, index) => (
                  <Checkbox
                    key={tool.value}
                    id={index === 0 ? domId("tools") : undefined}
                    name={domId("tools")}
                    value={tool.value}
                    checked={values.tools.includes(tool.value)}
                    aria-invalid={errors.tools ? true : undefined}
                    onChange={event => toggleTool(tool.value, event.target.checked)}
                  >
                    {tool.label}
                  </Checkbox>
                ))}
              </div>
              {/* エラーがないときも、読み上げの領域を置いておく（docs/components/field.md） */}
              <FieldError id={toolsErrorId} className="*:mt-2">
                {errors.tools}
              </FieldError>
            </fieldset>
          </FormSection>
        )}
        <Button type="submit" variant="primary" pending={submitting} pendingLabel={pendingLabel}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
