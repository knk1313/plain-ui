import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Field } from "../field/Field.js";
import { TokenInput } from "./TokenInput.js";

const meta = {
  title: "操作と入力/TokenInput",
  component: TokenInput,
  decorators: [Story => <div className="max-w-md"><Story /></div>],
} satisfies Meta<typeof TokenInput>;
// 値は各ストーリーの中の状態で持つため、args は使わない

export default meta;
type Story = StoryObj<Meta>;

const validateEmail = (text: string) =>
  /^[^\s@]+@[^\s@]+$/.test(text) ? undefined : "メールアドレスの形で入力してください（例：name@example.com）。";

// 共有する相手のメールアドレス。値の確かめは使う側から渡し、エラーは Field に出す
function ShareTo({ initial, initialError }: { initial: string[]; initialError?: string }) {
  const [emails, setEmails] = useState(initial);
  const [error, setError] = useState(initialError);
  return (
    <Field id="share-to" label="共有する相手" required error={error} description="メールアドレスを入れ、Enter キーか読点、カンマで区切ります。">
      <TokenInput
        type="email"
        autoComplete="email"
        value={emails}
        onChange={setEmails}
        listLabel="入れたメールアドレス"
        removeLabel={value => `「${value}」を外す`}
        validate={validateEmail}
        onErrorChange={setError}
      />
    </Field>
  );
}

// 付けたタグを外の状態で持つ（確かめない）
function Tags({ initial }: { initial: string[] }) {
  const [tags, setTags] = useState(initial);
  return (
    <Field id="tags" label="タグ" description="Enter キーか読点で区切ります。">
      <TokenInput value={tags} onChange={setTags} listLabel="付けたタグ" removeLabel={value => `「${value}」のタグを外す`} />
    </Field>
  );
}

export const Default: Story = { name: "値なし", render: () => <Tags initial={[]} /> };

export const WithValues: Story = { name: "値あり", render: () => <Tags initial={["見積もり", "提案書", "契約書"]} /> };

export const Email: Story = {
  name: "メールアドレス（確かめる）",
  render: () => <ShareTo initial={["yamada@example.com", "sato@example.com"]} />,
};

export const Invalid: Story = {
  name: "エラー",
  render: () => (
    <ShareTo initial={["yamada@example.com"]} initialError="メールアドレスの形で入力してください（例：name@example.com）。" />
  ),
};

export const Wrapped: Story = {
  name: "折り返し（長い値と多くの値）",
  render: () => (
    <div className="w-80">
      <Tags
        initial={["見積もり", "提案書", "契約書", "議事録", "2026年度の営業部の提案書と見積もりの控え", "請求書"]}
      />
    </div>
  ),
};

export const Disabled: Story = {
  name: "押せない",
  render: () => (
    <Field id="tags-disabled" label="タグ">
      <TokenInput disabled value={["見積もり", "提案書"]} onChange={() => {}} listLabel="付けたタグ" removeLabel={value => `「${value}」のタグを外す`} />
    </Field>
  ),
};
