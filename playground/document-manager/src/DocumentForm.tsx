import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Banner,
  Breadcrumb,
  Button,
  Checkbox,
  ErrorSummary,
  Field,
  Input,
  LinkButton,
  TextLink,
  Textarea,
  useToast,
  useUnsavedChanges,
} from "../../../components/index.js";
import { formatNumber } from "../../../lib/number.js";
import { saveDocument, useDocuments } from "./data.js";
import { navigate } from "./router.js";

// ドキュメントを作る・直す画面。入力を確かめる時機、エラーのまとめ、送信中と送信後は docs/form/ の決まりに沿う
// - 確かめる時機：送信したときと、入力欄から離れたとき。エラーの出ている入力欄だけ、入力中にも確かめ直す（FORM-001、FORM-002）
// - 送信したときにエラーがあれば、最初のエラーの入力欄へフォーカスを移し、2つ以上ならフォームの先頭にまとめを出す（FORM-005、FORM-006）
// - 送信中は2回目を受け付けない（FORM-011）。失敗したら入力を消さず、フォームの上にバナーを出す
// - 開いたときの値と違う間は、画面を離れる前に確認する（FORM-007、docs/form/unsaved-changes.md）
//   確認するのは、アプリの中のリンクで移るときと、ページを閉じる・読み込み直すときだけ。ブラウザの戻る・進むと、URL の手での書き換えは、
//   hashchange が出てからでは止められないので、確認できない（見本の限り）

type FieldId = "title" | "body";

const fields: { id: FieldId; label: string }[] = [
  { id: "title", label: "タイトル" },
  { id: "body", label: "本文" },
];

const limits: Record<FieldId, number> = { title: 255, body: 10000 };

function validate(id: FieldId, value: string): string | undefined {
  if (!value.trim()) return id === "title" ? "タイトルを入力してください。" : "本文を入力してください。";
  if (value.length > limits[id]) return `${formatNumber(limits[id])}文字以内で入力してください。`;
  return undefined;
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export function DocumentForm({ id }: { id?: number }) {
  const item = useDocuments().find(d => d.id === id);
  const toast = useToast();
  const editing = id !== undefined;
  const [values, setValues] = useState<Record<FieldId, string>>({ title: item?.title ?? "", body: item?.body ?? "" });
  const [errors, setErrors] = useState<Partial<Record<FieldId, string>>>({});
  // 送信したときに作ったまとめの項目。入力欄から離れたときに出たエラーは足さない
  const [summary, setSummary] = useState<FieldId[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  // 見本だけの切り替え。保存に失敗したときの見た目を確かめる
  const [failSample, setFailSample] = useState(false);
  // state の更新を待たずに、Enter キーで続けて送信したときの2回目を止める
  const submittingRef = useRef(false);
  // 保存していない変更。触れたかどうかではなく、開いたときの値と比べる
  const dirty = values.title !== (item?.title ?? "") || values.body !== (item?.body ?? "");
  const { confirmLeave, confirmDialog } = useUnsavedChanges(dirty);

  // アプリの中のリンク（# の後ろが / で始まる）で移る前に確認する。サイドバーやパンくずリストなど、
  // この画面の外のリンクも止めるため、document で受ける。エラーのまとめのリンク（#title）は止めない。
  // 変更がない間は登録せず、リンクの振る舞いを変えない
  useEffect(() => {
    if (!dirty) return;
    const onClick = (event: MouseEvent) => {
      // 新しいタブで開くときと、ほかの処理が止めたときは、そのままにする
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#/"]') : null;
      if (!link) return;
      event.preventDefault();
      const to = link.getAttribute("href")!.slice(1);
      confirmLeave(() => navigate(to));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [dirty, confirmLeave]);

  if (editing && !item) {
    return (
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">ドキュメントが見つかりません</h1>
        <TextLink href="#/documents">ドキュメントの一覧に戻る</TextLink>
      </section>
    );
  }

  const change = (field: FieldId, value: string) => {
    setValues(v => ({ ...v, [field]: value }));
    // エラーが出ている間だけ、入力中にも確かめ直す。直ったらすぐに消す
    if (errors[field]) setErrors(e => ({ ...e, [field]: validate(field, value) }));
  };
  const blur = (field: FieldId) => setErrors(e => ({ ...e, [field]: validate(field, values[field]) }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const next = Object.fromEntries(fields.map(f => [f.id, validate(f.id, values[f.id])])) as Partial<Record<FieldId, string>>;
    const invalid = fields.filter(f => next[f.id]).map(f => f.id);
    setErrors(next);
    if (invalid.length > 0) {
      setSummary(invalid.length >= 2 ? invalid : []);
      // 画面の並びで最初のエラーの入力欄へ移す
      document.getElementById(invalid[0])?.focus();
      return;
    }
    setSummary([]);
    setFailed(false);
    submittingRef.current = true;
    setSubmitting(true);
    // 見本なので、外の API は呼ばずに待つだけにする
    await wait(1000);
    submittingRef.current = false;
    setSubmitting(false);
    if (failSample) {
      setFailed(true);
      return;
    }
    const saved = saveDocument({ id, title: values.title.trim(), body: values.body });
    // 保存した結果は、詳細の画面で更新された内容として見せ、トーストで短く補う（docs/form/submitting.md）
    navigate(`/documents/${saved}`);
    toast(editing ? `${values.title.trim()}を保存しました。` : `${values.title.trim()}を作成しました。`);
  };

  // まとめには、送信したときにエラーだった入力欄のうち、まだ直っていないものだけを出す。すべて直ったら消す
  const remaining = fields
    .filter(f => summary.includes(f.id) && errors[f.id])
    .map(f => ({ id: f.id, label: f.label, message: errors[f.id]! }));
  const heading = editing ? "ドキュメントを編集する" : "ドキュメントを作成する";
  const backHref = editing ? `#/documents/${id}` : "#/documents";

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <Breadcrumb
          items={[
            { label: "ドキュメント", href: "#/documents" },
            ...(item ? [{ label: item.title, href: `#/documents/${item.id}` }] : []),
            { label: editing ? "編集" : "作成" },
          ]}
        />
        <h1 className="text-2xl font-semibold leading-normal">{heading}</h1>
      </section>

      {/* 見本だけの切り替え */}
      <fieldset className="rounded-lg border px-4">
        <legend className="px-2 text-sm text-muted-foreground">見本の状態</legend>
        <Checkbox checked={failSample} onChange={e => setFailSample(e.target.checked)}>保存に失敗させる</Checkbox>
      </fieldset>

      {/* ブラウザの入力の検査（吹き出し）は使わない */}
      <form noValidate onSubmit={submit} className="space-y-6">
        {failed && <Banner variant="danger">保存できませんでした。時間をおいてもう一度保存してください。</Banner>}
        <ErrorSummary items={remaining} />
        <div className="space-y-4">
          <Field id="title" label="タイトル" required error={errors.title}>
            <Input value={values.title} onChange={e => change("title", e.target.value)} onBlur={() => blur("title")} />
          </Field>
          <Field id="body" label="本文" required error={errors.body}>
            <Textarea rows={8} value={values.body} onChange={e => change("body", e.target.value)} onBlur={() => blur("body")} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" pending={submitting} pendingLabel="保存中">
            {editing ? "保存する" : "作成する"}
          </Button>
          <LinkButton href={backHref}>キャンセル</LinkButton>
        </div>
      </form>
      {confirmDialog}
    </div>
  );
}
