import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDownIcon, CircleAlertIcon, PaperclipIcon, RotateCcwIcon } from "lucide-react";
import {
  Button, Composer, ComposerAttachments, ReplyLoader, ComposerPanel, Spinner, type ComposerAttachment,
} from "../../../components/index.js";
import { Markdown } from "./Markdown.js";
import { commands, MAX_FILE_SIZE, type Conversation, type Message } from "./data.js";

// 一番下を見ているとみなす、下端からの距離（px）
const BOTTOM_SLACK = 8;
// 見本のアップロードで、割合を進める間隔と量
const UPLOAD_MS = 300;
const UPLOAD_STEP = 25;

interface ChatProps {
  conversation: Conversation;
  /** 送信中か、返答の生成中 */
  generating: boolean;
  onSend: (text: string, files: string[]) => void;
  onStop: () => void;
  onRetry: (messageId: string) => void;
}

function MessageItem({ message, onRetry }: { message: Message; onRetry: (id: string) => void }) {
  if (message.role === "user") {
    return (
      // 自分の送ったメッセージは右に寄せる。左に余白を残し、返答と見分けられるようにする。1行は max-w-prose までにする
      <li className="ml-auto flex max-w-prose flex-col items-end gap-2 pl-8">
        <h2 className="sr-only">あなた</h2>
        <div className="max-w-full rounded-lg bg-secondary px-4 py-2 text-base leading-relaxed text-secondary-foreground">
          <p className="whitespace-pre-wrap break-words">{message.text}</p>
          {message.files.length > 0 && (
            <ul aria-label="添付ファイル" className="mt-2 space-y-1 text-sm">
              {message.files.map(name => (
                <li key={name} className="flex items-center gap-2">
                  <PaperclipIcon aria-hidden="true" className="size-4 shrink-0 text-secondary-icon" />
                  <span className="break-all">{name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {message.status === "sending" && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Spinner />
            <span className="text-trim">送信中</span>
          </p>
        )}
        {message.status === "failed" && (
          // 送れなかったメッセージは、文を消さずに残し、その場で送り直せるようにする（interaction/result.md）
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="flex items-start gap-2 text-sm leading-relaxed text-danger-text">
              <span className="flex h-lh items-center">
                <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
              </span>
              送信できませんでした。通信の状態を確かめて、もう一度送信してください。
            </p>
            <Button size="sm" onClick={() => onRetry(message.id)}>
              <RotateCcwIcon aria-hidden="true" className="size-4 text-secondary-icon" />
              再送する
            </Button>
          </div>
        )}
      </li>
    );
  }
  return (
    // 返答は左に寄せる。右に余白を残す
    <li className="flex max-w-prose flex-col items-start gap-2 pr-8">
      <h2 className="sr-only">返答</h2>
      {message.text !== "" && (
        // 生成中の途中の文は、読み上げの領域に入れない（COMPONENTS-067）。aria-busy で、まだ増えることを伝える
        <div
          aria-busy={message.status === "streaming" || undefined}
          className="min-w-0 max-w-full rounded-lg border bg-card px-4 py-2 text-base leading-relaxed text-card-foreground"
        >
          <Markdown source={message.text} />
        </div>
      )}
      {message.status === "stopped" && <p className="text-xs text-muted-foreground">生成を止めました</p>}
    </li>
  );
}

export function Chat({ conversation, generating, onSend, onStop, onRetry }: ChatProps) {
  const last = conversation.messages.at(-1);
  // 返答の生成を始めていて、文がまだ出ていない間
  const waitingForReply = generating && last?.role === "assistant" && last.text === "";
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  // 添付が送れる状態でないときの知らせ。置いたままの読み上げの領域に入れる
  const [notice, setNotice] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const uploads = useRef(new Map<string, ReturnType<typeof setInterval>>());
  useEffect(() => () => uploads.current.forEach(timer => clearInterval(timer)), []);

  // Composer は入力欄の ref を受け取らないため、描いた後に入力欄の要素を探して覚える。
  // ComposerPanel は描いた後の effect で入力欄に属性を付けるので、それより先に動く useLayoutEffect で覚える
  useLayoutEffect(() => {
    inputRef.current = composerRef.current?.querySelector("textarea") ?? null;
  }, []);

  // 一番下を見ているときだけ、増えた返答を追いかける。上へスクロールしたら止め、「最新のメッセージへ」を出す
  const [following, setFollowing] = useState(true);
  const followingRef = useRef(true);
  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_SLACK;
    followingRef.current = atBottom;
    setFollowing(atBottom);
  };
  // 最後に追いかけて移った位置。スクロールのイベントが届く前に返答が増えても、上へ動かしたことに気づけるようにする
  const autoTopRef = useRef(0);
  const scrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    autoTopRef.current = el.scrollTop;
  };
  // 追いかけている間は、一番下へ移る。追いかけた位置より上にいるなら、スクロールのイベントが届く前に利用者が上へ動かした。
  // 引き戻さずに、追いかけるのをやめる
  const follow = () => {
    const el = scrollRef.current;
    if (!el || !followingRef.current) return;
    // 枠が高くなって下端が上がったとき（一番下のまま位置だけが小さくなったとき）は、上へ動かしたとみなさない
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_SLACK;
    if (!atBottom && el.scrollTop < autoTopRef.current - BOTTOM_SLACK) {
      followingRef.current = false;
      setFollowing(false);
      return;
    }
    scrollToBottom();
  };
  useLayoutEffect(follow, [conversation.messages]);
  // 書体の読み込みや幅の変化で高さが変わったときも、追いかけている間は一番下に保つ
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(follow);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  // 「/」で始まり、空白を含まない間だけ、コマンドの一覧を開く。Esc キーで閉じたときの文字では開き直さない
  const [closedAt, setClosedAt] = useState<string | null>(null);
  const query = text.startsWith("/") && !/\s/.test(text) ? text.slice(1) : null;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const added = Array.from(files).map((file, index) => ({
      item: { id: `${Date.now()}-${index}`, name: file.name, uploading: true, progress: 0 } as ComposerAttachment,
      tooLarge: file.size > MAX_FILE_SIZE,
    }));
    setAttachments(list => [
      ...list,
      ...added.map(({ item, tooLarge }) =>
        // 見本では、大きすぎるファイルをアップロードの失敗として示す
        tooLarge ? { id: item.id, name: item.name, error: "10MBより大きいファイルは添付できません。10MB以下のファイルを添付してください。" } : item,
      ),
    ]);
    setNotice("");
    for (const { item, tooLarge } of added) {
      if (tooLarge) continue;
      const timer = setInterval(() => {
        setAttachments(list =>
          list.map(a => {
            if (a.id !== item.id) return a;
            const progress = Math.min((a.progress ?? 0) + UPLOAD_STEP, 100);
            if (progress < 100) return { ...a, progress };
            clearInterval(timer);
            uploads.current.delete(item.id);
            // 「アップロードが終わってから」の知らせを、終わった後に残さない
            setNotice("");
            return { id: a.id, name: a.name };
          }),
        );
      }, UPLOAD_MS);
      uploads.current.set(item.id, timer);
    }
  };

  const removeAttachment = (id: string) => {
    clearInterval(uploads.current.get(id));
    uploads.current.delete(id);
    setAttachments(list => list.filter(a => a.id !== id));
    setNotice("");
  };

  const submit = (value: string) => {
    // アップロード中と、送れなかった添付があるときは送らない。入力した文は消さない
    if (attachments.some(a => a.uploading)) {
      setNotice("アップロードが終わってから送信してください。");
      return;
    }
    if (attachments.some(a => a.error)) {
      setNotice("添付できなかったファイルを外してから送信してください。");
      return;
    }
    onSend(value.trim(), attachments.map(a => a.name));
    setText("");
    setAttachments([]);
    setNotice("");
    // 送ったら、一番下へ移り、返答を追いかける
    followingRef.current = true;
    setFollowing(true);
  };

  return (
    <>
      <div className="relative min-h-0 flex-1">
        {/* relative で、中の見えない見出し（sr-only）を、スクロールする枠の中に収める。外に出ると、ページが縦にはみ出す */}
        <div ref={scrollRef} onScroll={handleScroll} className="relative h-full overflow-y-auto">
          <div ref={contentRef} className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
            <h1 className="break-words text-2xl font-semibold leading-normal">{conversation.title}</h1>
            {conversation.messages.length === 0 ? (
              <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                まだメッセージがありません。メッセージを入力して送信すると、返答が表示されます。
              </p>
            ) : (
              // メッセージの並びは読み上げの領域にしない（role="log" は増えるたびに読み上げる）
              <ol aria-label="メッセージ" className="space-y-6">
                {conversation.messages.map(message => <MessageItem key={message.id} message={message} onRetry={onRetry} />)}
              </ol>
            )}
            {/* 返答を待っている間は、返答が出る場所（並びの末尾）に示す。入力欄のそばには置かない（COMPONENTS-083）。
                返答の文が出始めたら、その文が生成中を示すので消す。置いたままにし、pending だけを切り替える（COMPONENTS-068） */}
            <ReplyLoader pending={waitingForReply} />
          </div>
        </div>
        {!following && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
            <Button
              size="sm"
              onClick={() => {
                followingRef.current = true;
                setFollowing(true);
                scrollToBottom();
                // ボタンは消えるので、続けて入力できる入力欄へフォーカスを移す
                inputRef.current?.focus();
              }}
            >
              <ArrowDownIcon aria-hidden="true" className="size-4 text-secondary-icon" />
              最新のメッセージへ
            </Button>
          </div>
        )}
      </div>
      <div className="shrink-0 border-t px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
        <div ref={composerRef} className="mx-auto max-w-3xl space-y-2">
          <Composer
            aria-label="メッセージ"
            placeholder="メッセージを入力"
            value={text}
            onChange={value => {
              setText(value);
              setClosedAt(null);
              setNotice("");
            }}
            onSubmit={submit}
            generating={generating}
            onStop={onStop}
            above={<ComposerAttachments items={attachments} onRemove={removeAttachment} emptyFocusRef={inputRef} />}
            // 送れない理由は、添付ごとの状態とは別の塊として、入力欄のすぐ上に置く（COMPONENTS-081）。
            // 下に置くと、出たときに入力欄とボタンが押し上げられる（COMPONENTS-084）
            notice={
              // 知らせがないときも、読み上げの領域は置いたままにする。入力欄との間は、知らせの側（mb-2）で空ける
              <div aria-live="polite">
                {notice && (
                  <p className="mb-2 flex items-start gap-2 text-sm leading-relaxed text-danger-text">
                    <span className="flex h-lh items-center">
                      <CircleAlertIcon aria-hidden="true" className="size-4 text-danger-icon" />
                    </span>
                    {notice}
                  </p>
                )}
              </div>
            }
            beside={
              <>
                <input ref={fileRef} type="file" multiple hidden onChange={e => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }} />
                <Button variant="ghost" size="icon" aria-label="ファイルを添付する" onClick={() => fileRef.current?.click()}>
                  <PaperclipIcon aria-hidden="true" className="size-4 text-icon" />
                </Button>
              </>
            }
          />
          <ComposerPanel
            anchor={inputRef}
            open={query !== null && closedAt !== text}
            label="コマンド"
            options={query === null ? [] : commands.filter(command => command.value.startsWith(query.toLowerCase()))}
            onSelect={option => setText(`/${option.value} `)}
            onClose={() => setClosedAt(text)}
          />
        </div>
      </div>
    </>
  );
}
