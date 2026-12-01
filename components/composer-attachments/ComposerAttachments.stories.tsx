import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { Textarea } from "../textarea/Textarea.js";
import { ComposerAttachments, type ComposerAttachment } from "./ComposerAttachments.js";

// 添付の下に入力欄を置いた、コンポーザーの形。入力欄は、最後の1件を外した後のフォーカスの移し先にする
function Frame({ initial }: { initial: ComposerAttachment[] }) {
  const [items, setItems] = useState(initial);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Textarea は ref を受け取らないため、描いた後に入力欄の要素を探して覚える
  useEffect(() => {
    inputRef.current = rootRef.current?.querySelector("textarea") ?? null;
  }, []);
  return (
    <div ref={rootRef} className="flex max-w-xl flex-col gap-2">
      <ComposerAttachments
        items={items}
        onRemove={id => setItems(current => current.filter(item => item.id !== id))}
        emptyFocusRef={inputRef}
      />
      <Textarea aria-label="メッセージ" placeholder="メッセージを入力" />
    </div>
  );
}

const meta = {
  title: "操作と入力/ComposerAttachments",
  component: ComposerAttachments,
  args: { items: [], onRemove: () => {}, emptyFocusRef: { current: null } },
} satisfies Meta<typeof ComposerAttachments>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  name: "添付したファイルを並べる",
  render: () => (
    <Frame
      initial={[
        { id: "1", name: "報告書.pdf" },
        { id: "2", name: "見積もり_2026年度.xlsx" },
        { id: "3", name: "IMG_2034.png" },
      ]}
    />
  ),
};

export const Uploading: Story = {
  name: "アップロード中（割合が分からないときと分かるとき）",
  render: () => (
    <Frame
      initial={[
        { id: "1", name: "議事録.docx", uploading: true },
        { id: "2", name: "会議の録画.mp4", uploading: true, progress: 40 },
        { id: "3", name: "報告書.pdf" },
      ]}
    />
  ),
};

export const WithError: Story = {
  name: "エラー",
  render: () => (
    <Frame
      initial={[
        { id: "1", name: "報告書.pdf" },
        {
          id: "2",
          name: "会議の録画.mp4",
          error: "アップロードできませんでした。時間をおいてもう一度添付してください。",
        },
      ]}
    />
  ),
};

export const LongName: Story = {
  name: "長い名前（幅に収まらないときは末尾を省く）",
  render: () => (
    <div className="w-64">
      <Frame initial={[{ id: "1", name: "2026年度の営業部の提案書と見積もりの控え（最終版）.pdf" }]} />
    </div>
  ),
};
