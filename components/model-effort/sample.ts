import type { ModelOption } from "./ModelEffort.js";

// ストーリーで共有するモデルの見本。呼び出し側が渡すデータの例で、提供元ごとに選べる推論強度が違う
const levels = [
  { value: "low", label: "低" },
  { value: "medium", label: "中" },
  { value: "high", label: "高" },
];

// 呼び出し側が渡すデータの例。提供元ごとに、選べる推論強度が違う
export const sampleModels: ModelOption[] = [
  { value: "claude-opus", label: "Claude Opus", provider: "Claude", efforts: levels, defaultEffort: "high" },
  { value: "claude-sonnet", label: "Claude Sonnet", provider: "Claude", efforts: levels, defaultEffort: "medium" },
  { value: "codex-max", label: "Codex Max", provider: "Codex", efforts: [...levels, { value: "xhigh", label: "最高" }], defaultEffort: "medium" },
  { value: "codex-mini", label: "Codex Mini", provider: "Codex", efforts: levels.slice(0, 2), defaultEffort: "low" },
  { value: "qwen-coder", label: "Qwen3 Coder", provider: "Qwen" },
];
