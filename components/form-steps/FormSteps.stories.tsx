import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type FormEvent } from "react";
import { FormSteps } from "./FormSteps.js";
import { Field } from "../field/Field.js";
import { Input } from "../input/Input.js";
import { RadioGroup, Radio } from "../radio/Radio.js";
import { Button } from "../button/Button.js";

const steps = ["共有する相手", "共有の範囲", "確認"];

const meta = {
  title: "操作と入力/FormSteps",
  component: FormSteps,
  args: { steps, current: 0, children: null },
} satisfies Meta<typeof FormSteps>;

export default meta;
type Story = StoryObj<typeof meta>;

// 値、確かめ方、次へ進むかどうかは、フォームの側で持つ。手順を移っても値は消えない（FORM-009）
function ShareForm({ initial }: { initial: number }) {
  const [step, setStep] = useState(initial);
  const [email, setEmail] = useState(initial > 0 ? "name@example.com" : "");
  const [scope, setScope] = useState("view");
  const [error, setError] = useState<string>();

  const next = (event: FormEvent) => {
    event.preventDefault();
    if (step === 0 && !email.includes("@")) {
      setError("メールアドレスの形で入力してください（例：name@example.com）。");
      document.getElementById("steps-email")?.focus();
      return;
    }
    setError(undefined);
    setStep(s => s + 1);
  };

  return (
    <form noValidate className="max-w-xl" onSubmit={next}>
      <FormSteps steps={steps} current={step}>
        <div className="space-y-6">
          {step === 0 && (
            <Field id="steps-email" label="共有する相手のメールアドレス" required error={error}>
              <Input type="email" value={email} onChange={event => setEmail(event.target.value)} />
            </Field>
          )}
          {step === 1 && (
            <RadioGroup legend="共有の範囲" name="scope" value={scope} onChange={setScope}>
              <Radio value="view">閲覧だけ</Radio>
              <Radio value="edit">編集もできる</Radio>
            </RadioGroup>
          )}
          {step === 2 && (
            <dl className="space-y-2 text-sm leading-relaxed">
              <div>
                <dt className="text-muted-foreground">共有する相手</dt>
                <dd>{email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">共有の範囲</dt>
                <dd>{scope === "view" ? "閲覧だけ" : "編集もできる"}</dd>
              </div>
            </dl>
          )}
          <div className="flex flex-wrap gap-2">
            {step > 0 && (
              <Button onClick={() => setStep(s => s - 1)}>前の手順に戻る</Button>
            )}
            {step < steps.length - 1 ? (
              <Button type="submit" variant="primary">次の手順へ進む</Button>
            ) : (
              <Button variant="primary">ドキュメントを共有する</Button>
            )}
          </div>
        </div>
      </FormSteps>
    </form>
  );
}

export const Default: Story = {
  name: "最初の手順",
  render: () => <ShareForm initial={0} />,
};

export const Middle: Story = {
  name: "途中の手順",
  render: () => <ShareForm initial={1} />,
};

export const Last: Story = {
  name: "最後の手順",
  render: () => <ShareForm initial={2} />,
};
