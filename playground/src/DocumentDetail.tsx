import { useState, type FormEvent } from "react";
import { Badge, Breadcrumb, Button, Card, Field, Input, Spinner } from "../../components/index.js";
import { documents, formatDate, statusLabel } from "./data.js";

export function DocumentDetail({ id }: { id: number }) {
  const item = documents.find(d => d.id === id);
  const [title, setTitle] = useState(item?.title ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  if (!item) {
    return (
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">ドキュメントが見つかりません</h1>
        <a href="#/documents" className="text-interactive-text">ドキュメントの一覧に戻る</a>
      </section>
    );
  }

  const save = (e: FormEvent) => {
    e.preventDefault();
    const message = !title.trim() ? "タイトルを入力してください。" : title.length > 255 ? "255文字以内で入力してください。" : undefined;
    if (message) {
      setError(message);
      // エラーのある入力欄にフォーカスを移し、読み上げでもエラーが伝わるようにする
      document.getElementById("title")?.focus();
      return;
    }
    setError(undefined);
    setSaving(true);
    setTimeout(() => setSaving(false), 1500);
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <Breadcrumb items={[{ label: "ドキュメント", href: "#/documents" }, { label: item.title }]} />
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold leading-normal">{item.title}</h1>
          <Badge variant={item.status === "draft" ? "inactive" : "info"}>{statusLabel[item.status]}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">最終更新：{formatDate(item.updatedAt)}</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold leading-normal">本文</h2>
        <p className="max-w-prose leading-relaxed">{item.body}</p>
      </section>

      <Card className="space-y-2">
        <h2 className="text-lg font-medium leading-normal">共有している相手</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{item.sharedWith.length ? item.sharedWith.join("、") : "まだ共有していません。"}</p>
      </Card>

      <form onSubmit={save} noValidate className="space-y-4">
        <h2 className="text-xl font-semibold leading-normal">タイトルを変える</h2>
        <Field id="title" label="タイトル" required error={error}>
          <Input value={title} onChange={e => setTitle(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={saving} aria-busy={saving}>
            {saving && <Spinner />}
            {saving ? "保存中" : "保存する"}
          </Button>
          <Button variant="danger">ゴミ箱に移動する</Button>
        </div>
      </form>
    </div>
  );
}
