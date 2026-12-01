import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type MouseEvent } from "react";
import { Banner } from "../banner/Banner.js";
import { Button } from "../button/Button.js";
import { Checkbox } from "../checkbox/Checkbox.js";
import { Field } from "../field/Field.js";
import { FieldError } from "../field-error/FieldError.js";
import { FormSection, type FormSectionLevel } from "../form-section/FormSection.js";
import { Radio, RadioGroup } from "../radio/Radio.js";
import { Textarea } from "../textarea/Textarea.js";

// アンケートのような質問の一覧を、1画面にまとめて答える形で描く（docs/components/question-form.md）。
// 質問は、種類、選択肢、必須を配列で受け取る。値、必須の確かめ、エラーのまとめ、最初のエラーへのフォーカス、送信中は、この部品が持つ。
// 送ったあとの結果（トースト、画面の移動）と、送る処理そのものは、使う側の onSubmit が持つ

export interface QuestionOption {
  /** 送る値。質問の中で重ならない文字列にする */
  value: string;
  /** 選択肢の文言 */
  label: string;
}

interface QuestionBase {
  /** 答えのキー。フォームの中で重ならない文字列にする */
  id: string;
  /** 質問の文。読み上げでは、入力欄やグループの名前になる。「質問1」のような番号だけにしない */
  label: string;
  /** 答えないと送れない質問。省いたときは false */
  required?: boolean;
}

/** 選択肢から1つ選ぶ質問。選択肢は5個まで（COMPONENTS-080） */
export interface SingleChoiceQuestion extends QuestionBase {
  type: "single";
  options: QuestionOption[];
}

/** 選択肢から0個以上を選ぶ質問。必須なら1つ以上 */
export interface MultipleChoiceQuestion extends QuestionBase {
  type: "multiple";
  options: QuestionOption[];
}

/** 自由に書く質問。複数行の入力欄で描く */
export interface TextQuestion extends QuestionBase {
  type: "text";
}

export type Question = SingleChoiceQuestion | MultipleChoiceQuestion | TextQuestion;

export interface QuestionSection {
  /** まとまりの見出し（FormSection の title） */
  title: string;
  questions: Question[];
}

/** 質問の id ごとの答え。1つ選ぶ質問と自由記述は文字列（答えていないときは空の文字列）、複数選ぶ質問は value の配列 */
export type QuestionAnswers = Record<string, string | string[]>;

/** 質問の id ごとの、どう直せばよいかを書いたエラー */
export type QuestionErrors = Record<string, string>;

export interface QuestionFormProps {
  /** 質問を、見出しで区切ったまとまりごとに並べる。まとまりごとに FormSection で描く */
  sections: QuestionSection[];
  /**
   * 必須の確かめを通ったときに、答えで呼ぶ。Promise が終わるまで、送信のボタンを送信中にする。
   * サーバーで見つかった、質問に結び付けられるエラーは、質問の id ごとのエラーを返す。送信したときのエラーと同じに出す。
   * 通信やサーバーの失敗は、例外で知らせる。フォームの上に、もう一度送信できることを書いたバナーを出す
   */
  onSubmit: (answers: QuestionAnswers) => Promise<QuestionErrors | void> | QuestionErrors | void;
  /** 送信のボタンの文言。押すと何が起きるかを書く（「回答を送信する」） */
  submitLabel: string;
  /** 送信中の文言。省いたときは「送信中」 */
  pendingLabel?: string;
  /** まとまりの見出しの階層。ページの h1 の下なら 2、ダイアログの中や h2 の節の中なら 3。省いたときは 2（COMPONENTS-047） */
  level?: FormSectionLevel;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 1つ選ぶ質問の選択肢の上限（docs/components.md の「選ぶ部品の使い分け」）
const MAX_SINGLE_OPTIONS = 5;

const FAILED_MESSAGE = "回答を送信できませんでした。時間をおいてもう一度送信してください。";

// 必須の質問の案内は、操作に合わせて「入力」と「選択」を使い分ける（docs/writing.md の「エラーと空の状態」）
function validate(question: Question, answer: string | string[]): string | undefined {
  if (!question.required) return undefined;
  if (question.type === "text") return typeof answer === "string" && answer.trim() !== "" ? undefined : "回答を入力してください。";
  if (question.type === "single") return answer ? undefined : "選択肢を1つ選択してください。";
  return Array.isArray(answer) && answer.length > 0 ? undefined : "選択肢を1つ以上選択してください。";
}

const emptyAnswer = (question: Question) => (question.type === "multiple" ? [] : "");

export function QuestionForm({ sections, onSubmit, submitLabel, pendingLabel = "送信中", level = 2, className }: QuestionFormProps) {
  const prefix = useId();
  const questions = sections.flatMap(section => section.questions);
  const [answers, setAnswers] = useState<QuestionAnswers>(() =>
    Object.fromEntries(questions.map(question => [question.id, emptyAnswer(question)])),
  );
  const [errors, setErrors] = useState<QuestionErrors>({});
  // 送信したときに作ったまとめの質問の id。直ったものは、描くときに外す
  const [summary, setSummary] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  // Enter キーでの送信も含め、送信中の2回目を、描き直しを待たずに止める（FORM-011）
  const submittingRef = useRef(false);

  // すべての質問が必須なら、項目ごとに「（必須）」を付けず、フォームの先頭に1回だけ書く（docs/components.md の「操作と入力」）
  const allRequired = questions.length > 0 && questions.every(question => question.required);

  // 型では防げない、選択肢の多い「1つ選ぶ質問」を、描くたびではなく1回だけ知らせる（COMPONENTS-080）
  const tooMany = questions.filter(question => question.type === "single" && question.options.length > MAX_SINGLE_OPTIONS).map(question => question.id).join(",");
  useEffect(() => {
    if (tooMany) console.warn(`QuestionForm: 1つ選ぶ質問の選択肢は${MAX_SINGLE_OPTIONS}個までにする（${tooMany}）`);
  }, [tooMany]);

  const domId = (questionId: string) => `${prefix}-${questionId}`;
  const answerOf = (question: Question) => answers[question.id] ?? emptyAnswer(question);

  const focusQuestion = (questionId: string) => document.getElementById(domId(questionId))?.focus();

  // エラーの出ている質問だけ、答えを変えたときにも確かめ直し、直ったらすぐに消す（FORM-001、FORM-002）
  const change = (question: Question, answer: string | string[]) => {
    setAnswers(current => ({ ...current, [question.id]: answer }));
    if (errors[question.id]) setErrors(current => withError(current, question.id, validate(question, answer)));
  };

  // 質問から離れたときに、その質問を確かめる。グループの中の選択肢どうしの移動では確かめない
  const leave = (question: Question) => (event: FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setErrors(current => withError(current, question.id, validate(question, answerOf(question))));
  };

  // 送信したときのエラーを出す。画面の並びで最初のエラーの質問へフォーカスを移し、2つ以上ならまとめを出す（docs/form/submit-errors.md）
  const showSubmitErrors = (found: QuestionErrors) => {
    const ids = questions.map(question => question.id).filter(id => found[id]);
    setErrors(found);
    setSummary(ids.length >= 2 ? ids : []);
    if (ids.length > 0) focusQuestion(ids[0]);
    return ids.length > 0;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setFailed(false);
    const found: QuestionErrors = {};
    for (const question of questions) {
      const error = validate(question, answerOf(question));
      if (error) found[question.id] = error;
    }
    if (showSubmitErrors(found)) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      // 後から足された質問も含め、今の質問の一覧の順で答えを渡す
      const serverErrors = await onSubmit(Object.fromEntries(questions.map(question => [question.id, answerOf(question)])));
      if (serverErrors) showSubmitErrors(serverErrors);
    } catch {
      setFailed(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // まとめには、まだ直っていない質問だけを残し、件数を合わせる。すべて直ったら消す
  const summaryItems = summary.filter(id => errors[id]);
  const labelOf = (id: string) => questions.find(question => question.id === id)?.label ?? id;
  const jump = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    focusQuestion(id);
  };

  return (
    // ブラウザの入力の検査は使わない。吹き出しが先に出て、各質問のエラーもまとめも出なくなる
    <form noValidate onSubmit={submit} className={className}>
      <div className="space-y-8">
        {(failed || summaryItems.length > 0 || allRequired) && (
          <div className="space-y-4">
            {failed && <Banner variant="danger">{FAILED_MESSAGE}</Banner>}
            {summaryItems.length > 0 && (
              <Banner variant="danger">
                <p>{summaryItems.length}件の回答を直してください。</p>
                <ul className="space-y-2">
                  {summaryItems.map(id => (
                    <li key={id}>
                      <a href={`#${domId(id)}`} className="underline" onClick={jump(id)}>
                        {labelOf(id)}：{errors[id]}
                      </a>
                    </li>
                  ))}
                </ul>
              </Banner>
            )}
            {allRequired && <p className="text-sm leading-relaxed text-muted-foreground">すべての項目が必須です。</p>}
          </div>
        )}
        {sections.map((section, index) => (
          <FormSection key={index} title={section.title} level={level}>
            {section.questions.map(question => (
              <div key={question.id} onBlur={leave(question)}>
                <QuestionInput
                  question={question}
                  id={domId(question.id)}
                  answer={answerOf(question)}
                  error={errors[question.id]}
                  // すべて必須のときは、先頭の1文で伝え、項目ごとの「（必須）」を出さない
                  showRequired={!allRequired && Boolean(question.required)}
                  onChange={answer => change(question, answer)}
                />
              </div>
            ))}
          </FormSection>
        ))}
        <Button type="submit" variant="primary" pending={submitting} pendingLabel={pendingLabel}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function withError(errors: QuestionErrors, id: string, error: string | undefined): QuestionErrors {
  if (error) return errors[id] === error ? errors : { ...errors, [id]: error };
  if (!(id in errors)) return errors;
  const { [id]: _removed, ...rest } = errors;
  return rest;
}

interface QuestionInputProps {
  question: Question;
  /** 質問の最初の入力欄の id。エラーのまとめのリンクと、送信したときのフォーカスの行き先になる */
  id: string;
  answer: string | string[];
  error?: string;
  showRequired: boolean;
  onChange: (answer: string | string[]) => void;
}

function QuestionInput({ question, id, answer, error, showRequired, onChange }: QuestionInputProps) {
  const required = Boolean(question.required);

  if (question.type === "text") {
    return (
      <Field id={id} label={question.label} required={showRequired} error={error}>
        {/* 「（必須）」を出さないときも、必須であることは読み上げで伝える */}
        <Textarea
          value={typeof answer === "string" ? answer : ""}
          aria-required={required || undefined}
          onChange={event => onChange(event.target.value)}
        />
      </Field>
    );
  }

  if (question.type === "single") {
    return (
      <RadioGroup
        legend={question.label}
        name={id}
        value={typeof answer === "string" ? answer : ""}
        onChange={onChange}
        required={showRequired}
        error={error}
      >
        {question.options.map((option, index) => (
          // 「（必須）」を出さないときも、Radio には required を付ける
          <Radio key={option.value} id={index === 0 ? id : undefined} value={option.value} required={required || undefined}>
            {option.label}
          </Radio>
        ))}
      </RadioGroup>
    );
  }

  const selected = Array.isArray(answer) ? answer : [];
  const errorId = `${id}-error`;
  // 複数選ぶ質問は、RadioGroup と同じく fieldset と legend で名前を付け、エラーはグループから指す。
  // チェックボックスに required は付けない（付けると、すべてを選ぶ必要があるという意味になる）
  return (
    <fieldset className="min-w-0" aria-describedby={error ? errorId : undefined}>
      <legend className="mb-2 text-sm font-medium leading-tight text-foreground">
        {question.label}
        {showRequired && <span className="font-normal text-muted-foreground">（必須）</span>}
      </legend>
      <div>
        {question.options.map((option, index) => (
          <Checkbox
            key={option.value}
            id={index === 0 ? id : undefined}
            name={id}
            value={option.value}
            checked={selected.includes(option.value)}
            aria-invalid={error ? true : undefined}
            onChange={event =>
              onChange(
                event.target.checked
                  ? question.options.map(o => o.value).filter(v => v === option.value || selected.includes(v))
                  : selected.filter(v => v !== option.value),
              )
            }
          >
            {option.label}
          </Checkbox>
        ))}
      </div>
      {/* エラーがないときも、読み上げの領域を置いておく（docs/components/field.md） */}
      <FieldError id={errorId} className="*:mt-2">
        {error}
      </FieldError>
    </fieldset>
  );
}
