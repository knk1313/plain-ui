import { useId } from "react";
import { Button } from "../button/Button.js";
import { Popover } from "../popover/Popover.js";
import { Radio, RadioGroup } from "../radio/Radio.js";

/** 推論強度の選択肢 */
export interface EffortOption {
  /** 値。モデルの中で重ならない文字列 */
  value: string;
  /** 見せる名前（「低」「中」「高」） */
  label: string;
}

/** モデルの選択肢 */
export interface ModelOption {
  /** 値。重ならない文字列 */
  value: string;
  /** 見せる名前（「Claude Opus」） */
  label: string;
  /** 提供元の名前（「Claude」「Codex」「Qwen」）。同じ提供元のモデルを、見出しの下にまとめる */
  provider?: string;
  /** 選べない理由や、モデルの補足。名前の下に小さく出す */
  description?: string;
  /** このモデルで選べる推論強度。省くか空にすると、推論強度を選べないモデルとして扱う */
  efforts?: EffortOption[];
  /** このモデルに切り替えたときの推論強度。省いたときは efforts の先頭。いまの推論強度が efforts にあれば、それを残す */
  defaultEffort?: string;
  /** 選べなくする。理由は description に書く */
  disabled?: boolean;
}

export interface ModelEffortProps {
  /** 選べるモデル。呼び出し側のデータをそのまま渡し、特定のサービスの形には依存しない */
  models: ModelOption[];
  /** いま使っているモデルの value。未設定のときは省く */
  model?: string;
  /** モデルを選んだときに、その value で呼ぶ */
  onModelChange: (model: string) => void;
  /** いまの推論強度の value。選べないモデルのときと未設定のときは省く */
  effort?: string;
  /** 推論強度を選んだとき、またはモデルを替えて推論強度が選べなくなったり替わったりしたときに呼ぶ。選べなくなったときは undefined */
  onEffortChange: (effort: string | undefined) => void;
  /** モデルの一覧を読み込んでいる間は true。開くボタンを処理中にし、押せなくする */
  loading?: boolean;
  /** 押せなくする（実行中は替えられないときなど）。いまの選択は開くボタンに残す */
  disabled?: boolean;
  /** 外側の配置（余白と幅）だけに使う */
  className?: string;
}

// 提供元ごとにまとめる。順は、モデルが初めに出てきた順を保つ
function groupByProvider(models: ModelOption[]): { provider: string | undefined; items: ModelOption[] }[] {
  const groups: { provider: string | undefined; items: ModelOption[] }[] = [];
  for (const item of models) {
    const group = groups.find(g => g.provider === item.provider);
    if (group) group.items.push(item);
    else groups.push({ provider: item.provider, items: [item] });
  }
  return groups;
}

// 使うモデルと推論強度（Reasoning Effort）を選ぶ。開くボタンの名前に、いまの選択（「Claude Opus・高」）を書き、
// 開いた中に、モデルと推論強度の2つの RadioGroup を置く（docs/components/model-effort.md）。
// Popover と RadioGroup の組み合わせで、選んでも閉じない（モデルを選んだ後に推論強度を選べるように）
export function ModelEffort({ models, model, onModelChange, effort, onEffortChange, loading = false, disabled = false, className }: ModelEffortProps) {
  const groupId = useId();
  const current = models.find(item => item.value === model);
  const efforts = current?.efforts ?? [];
  const currentEffort = efforts.find(item => item.value === effort);

  if (loading) {
    return (
      <Button pending pendingLabel="モデルを読み込み中" className={className}>
        モデル
      </Button>
    );
  }
  if (models.length === 0) {
    return <Button disabled className={className}>選べるモデルがありません</Button>;
  }

  const label = current ? (currentEffort ? `${current.label}・${currentEffort.label}` : current.label) : "モデルを選ぶ";
  if (disabled) {
    return <Button disabled className={className}>{label}</Button>;
  }

  const handleModel = (value: string) => {
    const next = models.find(item => item.value === value);
    if (!next) return;
    onModelChange(value);
    const nextEfforts = next.efforts ?? [];
    // いまの推論強度が使えるなら残す。使えないときは、既定の推論強度に替える（選べないモデルでは外す）
    if (nextEfforts.some(item => item.value === effort)) return;
    // defaultEffort が、そのモデルの推論強度にないときは、先頭に替える
    const fallback = nextEfforts.find(item => item.value === next.defaultEffort) ?? nextEfforts[0];
    onEffortChange(fallback?.value);
  };

  return (
    <Popover label={label} className={className}>
      <div className="space-y-4">
        <RadioGroup legend="モデル" name={`${groupId}-model`} value={model ?? ""} onChange={handleModel}>
          {/* 提供元ごとに見出しを付けて並べる。提供元のないモデルは、見出しなしで先頭に置く */}
          {groupByProvider(models).map(group => (
            <div key={group.provider ?? ""} role="group" aria-label={group.provider}>
              {group.provider && <p aria-hidden="true" className="mt-2 text-xs font-medium text-muted-foreground">{group.provider}</p>}
              {group.items.map(item => (
                <Radio key={item.value} value={item.value} disabled={item.disabled}>
                  <span className="block">{item.label}</span>
                  {item.description && <span className="block text-xs text-muted-foreground">{item.description}</span>}
                </Radio>
              ))}
            </div>
          ))}
        </RadioGroup>
        {/* モデルを選んでいないときは、推論強度の欄ごと出さない。選べないモデルでは、選べない理由を文で伝える */}
        {current &&
          (efforts.length > 0 ? (
            <RadioGroup legend="推論強度" name={`${groupId}-effort`} value={effort ?? ""} onChange={onEffortChange}>
              {efforts.map(item => (
                <Radio key={item.value} value={item.value}>
                  {item.label}
                </Radio>
              ))}
            </RadioGroup>
          ) : (
            <p className="text-sm text-muted-foreground">このモデルでは、推論強度を選べません。</p>
          ))}
      </div>
    </Popover>
  );
}
