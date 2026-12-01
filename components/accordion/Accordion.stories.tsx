import type { Meta, StoryObj } from "@storybook/react-vite";
import { Accordion, AccordionItem } from "./Accordion.js";

const meta = {
  title: "まとめ方と切り替え/Accordion",
  component: Accordion,
  args: { children: null },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

// 見出しは開閉の行の中ではなく、アコーディオンの前に置く
export const Default: Story = {
  name: "いくつでも同時に開ける",
  render: args => (
    <section className="max-w-xl">
      <h2 className="mb-4 text-xl font-semibold">よくある質問</h2>
      <Accordion {...args}>
        <AccordionItem label="ゴミ箱に移動したドキュメントは、いつ消えますか" defaultOpen>
          <p>ゴミ箱に移動してから30日後に、完全に削除されます。それまでは元に戻せます。</p>
        </AccordionItem>
        <AccordionItem label="共有したリンクを止めるには">
          <p>共有の設定で「リンクを知っている全員」をオフにします。</p>
        </AccordionItem>
        <AccordionItem label="編集の権限を依頼するには">
          <p>ドキュメントの作成者か、管理者に依頼します。</p>
        </AccordionItem>
      </Accordion>
    </section>
  ),
};

export const Exclusive: Story = {
  name: "同時に1つだけ開く",
  args: { exclusive: true },
  render: args => (
    <section className="max-w-xl">
      <h2 className="mb-4 text-xl font-semibold">詳しい設定</h2>
      <Accordion {...args}>
        <AccordionItem label="通知" defaultOpen>
          <p>コメントが付いたときに、メールで知らせます。</p>
        </AccordionItem>
        <AccordionItem label="書き出し">
          <p>PDFとMarkdownで書き出せます。</p>
        </AccordionItem>
        <AccordionItem label="履歴の保存期間">
          <p>変更の履歴を90日間残します。</p>
        </AccordionItem>
      </Accordion>
    </section>
  ),
};

// 名前が折り返したとき。右端のアイコンは、名前の1行目に揃う（pnpm check:alignment で測る）
export const WrappedLabel: Story = {
  name: "名前が折り返す",
  render: args => (
    <section className="max-w-xs">
      <h2 className="mb-4 text-xl font-semibold">よくある質問</h2>
      <Accordion {...args}>
        <AccordionItem label="ゴミ箱に移動したドキュメントは、何日後に完全に削除されますか" defaultOpen>
          <p>ゴミ箱に移動してから30日後に、完全に削除されます。それまでは元に戻せます。</p>
        </AccordionItem>
        <AccordionItem label="共有したリンクを止めるには">
          <p>共有の設定で「リンクを知っている全員」をオフにします。</p>
        </AccordionItem>
      </Accordion>
    </section>
  ),
};
