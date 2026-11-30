import { PencilIcon } from "lucide-react";
import { Badge, Breadcrumb, Button, Card, LinkButton, TextLink, useToast } from "../../../components/index.js";
import { formatDate, moveToTrash, restoreFromTrash, statusLabel, statusVariant, useDocuments } from "./data.js";
import { navigate } from "./router.js";

export function DocumentDetail({ id }: { id: number }) {
  const item = useDocuments().find(d => d.id === id);
  const toast = useToast();

  if (!item) {
    return (
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">ドキュメントが見つかりません</h1>
        <TextLink href="#/documents">ドキュメントの一覧に戻る</TextLink>
      </section>
    );
  }

  // ゴミ箱への移動は取り消せる軽い操作なので、確認せずに実行し、「元に戻す」を用意する（docs/interaction/before.md の INTERACTION-001）。
  // このドキュメントはもう開けないので、一覧へ移る
  const trash = () => {
    moveToTrash(item.id);
    navigate("/documents");
    toast(`${item.title}をゴミ箱に移動しました。`, { action: { label: "元に戻す", onClick: () => restoreFromTrash([item.id]) } });
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <Breadcrumb items={[{ label: "ドキュメント", href: "#/documents" }, { label: item.title }]} />
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold leading-normal">{item.title}</h1>
          <Badge variant={statusVariant[item.status]}>{statusLabel[item.status]}</Badge>
        </div>
        <p className="text-xs text-muted-foreground">最終更新：{formatDate(item.updatedAt)}</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <LinkButton href={`#/documents/${item.id}/edit`} variant="primary">
          <PencilIcon aria-hidden="true" className="size-4" />
          編集する
        </LinkButton>
        <Button variant="danger" onClick={trash}>ゴミ箱に移動する</Button>
      </div>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold leading-normal">本文</h2>
        <p className="max-w-prose whitespace-pre-wrap leading-relaxed">{item.body}</p>
      </section>

      <Card className="space-y-2">
        <h2 className="text-lg font-medium leading-normal">共有している相手</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{item.sharedWith.length ? item.sharedWith.join("、") : "まだ共有していません。"}</p>
      </Card>
    </div>
  );
}
