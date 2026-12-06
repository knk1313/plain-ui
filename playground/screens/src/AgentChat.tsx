import { useEffect, useRef, useState } from "react";
import { PaperclipIcon } from "lucide-react";
import {
  AgentStep,
  AgentSteps,
  AgentThinking,
  Avatar,
  Button,
  ComposerAttachments,
  Field,
  ModelEffort,
  PromptBox,
  ReplyLoader,
  Select,
  Spinner,
  WebSearchResults,
  type ComposerAttachment,
  type ModelOption,
} from "../../../components/index.js";
// 返答の本文の Markdown は、チャットの見本（playground/chat/）と同じ描き方にする（docs/components/chat-message.md の「返答の書き方」）
import { Markdown, toPlainText } from "../../chat/src/Markdown.js";
import {
  agents,
  dummyAgentReply,
  initialAgentMessages,
  type AgentChatMessage,
  type AgentId,
  type AgentMessage,
} from "./data.js";

// 複数のエージェントとのチャット。メッセージの並べ方、読み上げ、生成を止めた後は、チャットの見本（playground/chat/）にそろえる
// （docs/components/chat-message.md）。返答は、どのエージェントが送ったかを、見える見出し（アバターと名前）で分ける（COMPONENTS-127）。
// 返答の中には、考えた過程（AgentThinking）、ウェブ検索の結果（WebSearchResults）、作業の手順（AgentSteps）を、本文の上に置く

// 使うモデルと推論強度の選択肢。提供元ごとに、選べる推論強度が違う
const levels = [
  { value: "low", label: "低" },
  { value: "medium", label: "中" },
  { value: "high", label: "高" },
];
const models: ModelOption[] = [
  { value: "claude-opus", label: "Claude Opus", provider: "Claude", efforts: levels, defaultEffort: "high" },
  { value: "claude-sonnet", label: "Claude Sonnet", provider: "Claude", efforts: levels, defaultEffort: "medium" },
  { value: "codex-max", label: "Codex Max", provider: "Codex", efforts: [...levels, { value: "xhigh", label: "最高" }], defaultEffort: "medium" },
  { value: "qwen-coder", label: "Qwen3 Coder", provider: "Qwen" },
];

const agentName = (id: AgentId) => agents.find(agent => agent.id === id)?.name ?? id;

// 送ってから返答が出るまでの時間（見本の返答は、少しずつは出さずに、まとめて出す）
const SEND_MS = 800;

function AgentReply({ message }: { message: AgentMessage }) {
  const name = agentName(message.agent);
  const working = message.status === "working";
  return (
    // 返答は左に寄せる。右に余白を残す（docs/components/chat-message.md の「吹き出しの色と幅」）
    <li className="flex max-w-prose flex-col items-start gap-2 pr-8">
      {/* 複数のエージェントがいるので、送った人を見える見出しで書く。読み上げでも、見出しで次のメッセージへ移れる */}
      <h2 className="flex items-center gap-2 text-sm font-medium leading-tight">
        <Avatar name={name} size="sm" decorative />
        {name}
      </h2>
      {message.thinking && (
        <AgentThinking thinking={working && message.text === ""} seconds={message.thinking.seconds} className="w-full">
          {message.thinking.text}
        </AgentThinking>
      )}
      {message.search && <WebSearchResults queries={message.search.queries} results={message.search.results} className="w-full" />}
      {message.steps && (
        <AgentSteps aria-label={`${name}の作業の手順`} className="w-full">
          {message.steps.map(step => (
            <AgentStep key={step.title} title={step.title} status={step.status} detail={step.detail} />
          ))}
        </AgentSteps>
      )}
      {message.text !== "" && (
        // 生成中の途中の文は、読み上げの領域に入れない（COMPONENTS-067）。aria-busy で、まだ増えることを伝える
        <div
          aria-busy={working || undefined}
          className="min-w-0 max-w-full rounded-lg border bg-card px-4 py-2 text-base leading-relaxed text-card-foreground"
        >
          <Markdown source={message.text} />
        </div>
      )}
      {message.status === "stopped" && <p className="text-xs text-muted-foreground">生成を止めました</p>}
    </li>
  );
}

function MessageItem({ message }: { message: AgentChatMessage }) {
  if (message.role === "agent") return <AgentReply message={message} />;
  return (
    // 自分の送ったメッセージは右に寄せる。送った相手を、吹き出しの下に書く
    <li className="ml-auto flex max-w-prose flex-col items-end gap-2 pl-8">
      <h2 className="sr-only">あなた</h2>
      <div className="max-w-full rounded-lg bg-secondary px-4 py-2 text-base leading-relaxed text-secondary-foreground">
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        {message.status === "sending" && <Spinner />}
        <span className="text-trim">
          {agentName(message.to)}へ{message.status === "sending" && "、送信中"}
        </span>
      </p>
    </li>
  );
}

export interface AgentChatProps {
  /** 最初のメッセージ。Storybook の「作業中」のストーリーで、作業中の返答から開くときに渡す。省くと見本のデータを使う */
  initial?: AgentChatMessage[];
}

export function AgentChat({ initial = initialAgentMessages }: AgentChatProps) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [to, setTo] = useState<AgentId>("writer");
  const [model, setModel] = useState<string | undefined>("claude-opus");
  const [effort, setEffort] = useState<string | undefined>("high");
  // 見本では、資料を1つ添えた状態から始める
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([{ id: "q3", name: "Q3 board update.pdf" }]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // 生成が終わった返答の全文。置いたままの読み上げの領域に入れ、一度だけ読ませる（docs/components/chat-message.md の「読み上げ」）
  const [announcement, setAnnouncement] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const last = messages.at(-1);
  // 送ってから、返答が出るまで
  const waiting = last?.role === "user" && last.status === "sending";
  const generating = waiting || (last?.role === "agent" && last.status === "working");

  const send = (value: string) => {
    const id = `${Date.now()}`;
    const agent = to;
    setAnnouncement("");
    setMessages(list => [...list, { id, role: "user", text: value.trim(), to: agent, status: "sending" }]);
    setText("");
    setAttachments([]);
    timer.current = setTimeout(() => {
      const reply = dummyAgentReply(value.trim());
      setMessages(list => [
        ...list.map(m => (m.id === id && m.role === "user" ? { ...m, status: "sent" as const } : m)),
        { id: `${id}-reply`, role: "agent", agent, text: reply, status: "done" },
      ]);
      setAnnouncement(`${agentName(agent)}：${toPlainText(reply)}`);
    }, SEND_MS);
  };

  // 生成を止める。それまでに出た返答は消さずに残し、「生成を止めました」を続けて一度だけ読ませる（COMPONENTS-106）
  const stop = () => {
    clearTimeout(timer.current);
    if (!last) return;
    if (last.role === "agent") {
      setMessages(list => list.map(m => (m.id === last.id && m.role === "agent" ? { ...m, status: "stopped" as const } : m)));
      setAnnouncement(`${toPlainText(last.text)}\n生成を止めました`);
      return;
    }
    setMessages(list => [
      ...list.map(m => (m.id === last.id && m.role === "user" ? { ...m, status: "sent" as const } : m)),
      { id: `${last.id}-reply`, role: "agent", agent: last.to, text: "", status: "stopped" },
    ]);
    setAnnouncement("生成を止めました");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-4">
        <h1 className="break-words text-2xl font-semibold leading-normal">冬のキャンペーンの準備</h1>
        <ul aria-label="会話に加わっているエージェント" className="flex flex-wrap gap-x-6 gap-y-2">
          {agents.map(agent => (
            <li key={agent.id} className="flex items-center gap-2 text-sm">
              <Avatar name={agent.name} size="sm" decorative />
              <span>
                <span className="font-medium">{agent.name}</span>
                <span className="text-muted-foreground">：{agent.role}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {/* メッセージの並びは読み上げの領域にしない（COMPONENTS-105） */}
      <ol aria-label="メッセージ" className="space-y-6">
        {messages.map(message => (
          <MessageItem key={message.id} message={message} />
        ))}
      </ol>
      {/* 返答を待っている間は、返答が出る場所（並びの末尾）に示す。置いたままにし、pending だけを切り替える（COMPONENTS-068） */}
      <ReplyLoader pending={waiting} />
      <div className="space-y-4 border-t pt-4">
        <Field id="agent-to" label="送る相手">
          <Select value={to} onChange={event => setTo(event.target.value as AgentId)}>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </Select>
        </Field>
        <PromptBox
          ref={inputRef}
          aria-label="メッセージ"
          placeholder="メッセージを入力"
          value={text}
          onChange={setText}
          onSubmit={send}
          generating={generating}
          onStop={stop}
          above={<ComposerAttachments items={attachments} onRemove={id => setAttachments(list => list.filter(a => a.id !== id))} emptyFocusRef={inputRef} />}
          actions={
            <>
              <Button variant="ghost" size="icon" aria-label="ファイルを添付する">
                <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
              </Button>
              <ModelEffort models={models} model={model} onModelChange={setModel} effort={effort} onEffortChange={setEffort} />
            </>
          }
          branch="main"
          folder="winter-campaign"
        />
      </div>
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
    </div>
  );
}
