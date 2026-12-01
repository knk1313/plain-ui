import type { Meta, StoryObj } from "@storybook/react-vite";
import { FormSection } from "./FormSection.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { Textarea } from "../textarea/Textarea.js";
import { Button } from "../button/Button.js";

const meta = {
  title: "操作と入力/FormSection",
  component: FormSection,
  args: { title: "基本の情報", children: null },
} satisfies Meta<typeof FormSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// 既にある内容の編集や、設定の画面。まとまりどうしは space-y-8 で離し、送信のボタンはフォームの末尾に1つだけ置く
export const Default: Story = {
  name: "見出しで区切る",
  render: () => (
    <form noValidate className="max-w-xl space-y-8" onSubmit={event => event.preventDefault()}>
      <FormSection title="基本の情報">
        <Field id="section-title" label="タイトル" required description="255文字以内で入力してください。">
          <Input defaultValue="週次の定例の議事録" />
        </Field>
        <Field id="section-summary" label="概要">
          <Textarea defaultValue="開発チームの週次の定例で決まったことをまとめる。" />
        </Field>
      </FormSection>
      <FormSection title="共有の設定">
        <Field id="section-email" label="共有する相手のメールアドレス">
          <Input type="email" defaultValue="name@example.com" />
        </Field>
      </FormSection>
      <Button type="submit" variant="primary">変更を保存する</Button>
    </form>
  ),
};

// ダイアログの中や、h2 の節の中に置くときは、見出しを h3 にする
export const Level3: Story = {
  name: "見出しの階層が3",
  render: () => (
    <section className="max-w-xl space-y-6">
      <h2 className="text-xl font-semibold leading-normal">ドキュメントの設定</h2>
      <form noValidate className="space-y-8" onSubmit={event => event.preventDefault()}>
        <FormSection title="基本の情報" level={3}>
          <Field id="level3-title" label="タイトル" required>
            <Input defaultValue="週次の定例の議事録" />
          </Field>
        </FormSection>
        <FormSection title="共有の設定" level={3}>
          <Field id="level3-email" label="共有する相手のメールアドレス">
            <Input type="email" defaultValue="name@example.com" />
          </Field>
        </FormSection>
        <Button type="submit" variant="primary">変更を保存する</Button>
      </form>
    </section>
  ),
};
