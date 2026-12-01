import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../button/Button.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { Label } from "../label/Label.js";
import { Radio, RadioGroup } from "../radio/Radio.js";
import { Switch } from "../switch/Switch.js";
import { SettingsModal, SettingsSection } from "./SettingsModal.js";

const meta = {
  title: "ダイアログ/SettingsModal",
  component: SettingsModal,
} satisfies Meta<typeof SettingsModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const args = { open: false, onClose: () => {}, title: "設定", value: "profile", onChange: () => {}, children: null };

// 押した時点で反映する設定（スイッチ）の行。ラベルが折り返しても、スイッチはラベルの1行目に揃える
function SwitchRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex min-h-11 items-center">
      <div className="flex flex-1 items-start justify-between gap-4">
        <Label htmlFor={id}>{label}</Label>
        <span className="flex h-lh shrink-0 items-center text-sm leading-tight">
          <Switch id={id} checked={checked} onChange={onChange} />
        </span>
      </div>
    </div>
  );
}

// 設定モーダルの見本。save を差し替えて、保存中の見た目を作る。
// プロフィールは保存のボタンで反映し、保存している間は pending で閉じなくする。通知はスイッチで押した時点で反映する。
// プロフィールに保存していない変更がある間は dirty にし、閉じる前に確認する
function SettingsExample({ save, initial = "profile" }: { save: () => Promise<unknown>; initial?: string }) {
  const [open, setOpen] = useState(false);
  // 実際の画面では、URLのクエリ（?settings=notifications など）から読んだ値を渡す
  const [section, setSection] = useState(initial);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState(true);
  const [comment, setComment] = useState(false);
  const [theme, setTheme] = useState("system");
  const [saved, setSaved] = useState({ name: "近藤 優太", email: "kondo@example.com" });
  const [profile, setProfile] = useState(saved);
  const dirty = profile.name !== saved.name || profile.email !== saved.email;
  return (
    <>
      <Button onClick={() => setOpen(true)}>設定を開く</Button>
      <SettingsModal open={open} onClose={() => setOpen(false)} title="設定" value={section} onChange={setSection} pending={pending} dirty={dirty}>
        <SettingsSection value="profile" label="プロフィール">
          <form
            className="space-y-6"
            onSubmit={async event => {
              event.preventDefault();
              setPending(true);
              try {
                await save();
                setSaved(profile);
              } finally {
                setPending(false);
              }
            }}
          >
            <div className="space-y-4">
              <Field id="settings-name" label="表示名" required>
                <Input value={profile.name} onChange={event => setProfile(current => ({ ...current, name: event.target.value }))} />
              </Field>
              <Field id="settings-email" label="メールアドレス" required description="通知の送り先になります。">
                <Input
                  type="email"
                  autoComplete="email"
                  value={profile.email}
                  onChange={event => setProfile(current => ({ ...current, email: event.target.value }))}
                />
              </Field>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" pending={pending} pendingLabel="保存中">保存する</Button>
            </div>
          </form>
        </SettingsSection>
        <SettingsSection value="notifications" label="通知">
          <div className="space-y-2">
            <SwitchRow id="settings-notify-email" label="メールで通知する" checked={email} onChange={setEmail} />
            <SwitchRow id="settings-notify-comment" label="コメントを通知する" checked={comment} onChange={setComment} />
          </div>
        </SettingsSection>
        <SettingsSection value="appearance" label="表示">
          <RadioGroup legend="テーマ" name="settings-theme" value={theme} onChange={setTheme}>
            <Radio value="system">端末の設定に合わせる</Radio>
            <Radio value="light">ライト</Radio>
            <Radio value="dark">ダーク</Radio>
          </RadioGroup>
        </SettingsSection>
      </SettingsModal>
    </>
  );
}

export const Default: Story = {
  name: "基本",
  args,
  // 保存すると1秒の保存中を経て、開いたまま戻る
  render: () => <SettingsExample save={() => new Promise(resolve => setTimeout(resolve, 1000))} />,
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  ...Default,
  name: "開いた状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定を開く" }));
  },
};

// 別の項目を選んだ状態。768px未満では、一覧から項目を押して内容へ進んだ状態になる
export const NotificationsOpened: Story = {
  ...Default,
  name: "通知を選んだ状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定を開く" }));
    const dialog = await canvas.findByRole("dialog");
    const tab = [...dialog.querySelectorAll<HTMLElement>('[role="tab"]')].find(element => element.textContent === "通知")!;
    await userEvent.click(tab);
  },
};

// 保存が終わらないまま止めて、保存中の見た目を見る。Escキー、暗幕、× では閉じない
export const Pending: Story = {
  ...Default,
  name: "保存中",
  render: () => <SettingsExample save={() => new Promise(() => {})} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定を開く" }));
    const dialog = await canvas.findByRole("dialog");
    const submit = [...dialog.querySelectorAll("button")].find(button => button.textContent?.includes("保存する"))!;
    await userEvent.click(submit);
  },
};

// 保存していない変更があるまま閉じようとしたときに、変更を破棄するかの確認を重ねて出す（Dialog の dirty と同じ）
export const DirtyClosing: Story = {
  ...Default,
  name: "閉じる前の確認",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "設定を開く" }));
    const dialog = await canvas.findByRole("dialog");
    // 768px未満では一覧から見せるので、プロフィールを押して内容へ進む（768px以上では選んだまま）
    const tab = [...dialog.querySelectorAll<HTMLElement>('[role="tab"]')].find(element => element.textContent === "プロフィール")!;
    await userEvent.click(tab);
    const input = dialog.querySelector<HTMLInputElement>("#settings-name")!;
    await userEvent.type(input, "（編集中）");
    // Escキー、暗幕でも同じ確認を出す。ここでは閉じるボタン（×）で閉じようとする
    await userEvent.click(canvas.getByRole("button", { name: "閉じる" }));
    await canvas.findByRole("alertdialog");
  },
};
