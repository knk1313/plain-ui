import { useCallback, useEffect, useRef, useState } from "react";
import { MenuIcon, MoonIcon, PlusIcon, SunIcon } from "lucide-react";
import { Button, Drawer, NavLink, SkipLink } from "../../../components/index.js";
import { Chat } from "./Chat.js";
import { toPlainText } from "./Markdown.js";
import { dummyReply, initialConversations, type Conversation, type Message, type ReplyMessage, type UserStatus } from "./data.js";

// 自分の送ったメッセージの状態を替える
function setUserStatus(messages: Message[], id: string, status: UserStatus): Message[] {
  return messages.map(m => (m.id === id && m.role === "user" ? { ...m, status } : m));
}

// 返答の本文と状態を替える
function setReply(messages: Message[], id: string, change: Partial<Pick<ReplyMessage, "text" | "status">>): Message[] {
  return messages.map(m => (m.id === id && m.role === "assistant" ? { ...m, ...change } : m));
}

// 送ってから返答を作り始めるまでの時間（送信中）と、返答を少しずつ足す間隔と量
const SEND_MS = 600;
const CHUNK_MS = 40;
const CHUNK_CHARS = 4;

// URL の # の後ろで会話を切り替える（#/c/3）
function useConversationId(fallback: string): string {
  const read = () => location.hash.match(/^#\/c\/(.+)$/)?.[1] ?? fallback;
  const [id, setId] = useState(read);
  useEffect(() => {
    const onChange = () => setId(read());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  return id;
}

function ConversationNav({ conversations, currentId, onNew }: { conversations: Conversation[]; currentId: string; onNew: () => void }) {
  return (
    <div className="space-y-4">
      {/* 主要なボタンは、入力欄の送信の1つだけにする */}
      <Button className="w-full" onClick={onNew}>
        <PlusIcon aria-hidden="true" className="size-4 text-secondary-icon" />
        新しい会話を始める
      </Button>
      <ul className="space-y-1">
        {conversations.map(item => (
          <li key={item.id}>
            <NavLink href={`#/c/${item.id}`} current={item.id === currentId}>
              <span className="line-clamp-2">{item.title}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function App() {
  const [conversations, setConversations] = useState(initialConversations);
  const currentId = useConversationId(initialConversations[0].id);
  const current = conversations.find(item => item.id === currentId) ?? conversations[0];
  const [drawerOpen, setDrawerOpen] = useState(false);
  // 生成が終わった返答の全文。読み上げの領域に入れて、一度だけ読ませる（生成中は空にしておく）
  const [announcement, setAnnouncement] = useState("");
  const currentIdRef = useRef(current.id);
  currentIdRef.current = current.id;
  // 会話ごとの、送信中と生成中のタイマー
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => () => timers.current.forEach(timer => clearTimeout(timer)), []);

  // 最初はOSの設定に従う（data-theme を付けない）。?theme=dark か ?theme=light で、モードを決めて開ける
  const [theme, setTheme] = useState<"light" | "dark" | null>(() => {
    const t = new URLSearchParams(location.search).get("theme");
    return t === "dark" || t === "light" ? t : null;
  });
  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme;
  }, [theme]);
  const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;

  // 会話を移ったら、前の会話の読み上げを残さない
  useEffect(() => setAnnouncement(""), [current.id]);

  const update = useCallback((conversationId: string, change: (messages: Message[]) => Message[]) => {
    setConversations(list => list.map(item => (item.id === conversationId ? { ...item, messages: change(item.messages) } : item)));
  }, []);

  // 送信中（SEND_MS）の後に、返答を少しずつ足していく。返答はダミーで、外の API は呼ばない
  const startReply = useCallback(
    (conversationId: string, userId: string, text: string, files: string[]) => {
      setAnnouncement("");
      const full = dummyReply(text, files);
      const replyId = `${userId}-reply`;
      timers.current.set(
        conversationId,
        setTimeout(() => {
          update(conversationId, messages => [
            ...setUserStatus(messages, userId, "sent"),
            { id: replyId, role: "assistant", text: "", status: "streaming" },
          ]);
          let length = 0;
          const step = () => {
            length = Math.min(length + CHUNK_CHARS, full.length);
            const done = length === full.length;
            update(conversationId, messages => setReply(messages, replyId, { text: full.slice(0, length), status: done ? "done" : "streaming" }));
            if (done) {
              timers.current.delete(conversationId);
              if (conversationId === currentIdRef.current) setAnnouncement(toPlainText(full));
              return;
            }
            timers.current.set(conversationId, setTimeout(step, CHUNK_MS));
          };
          timers.current.set(conversationId, setTimeout(step, CHUNK_MS));
        }, SEND_MS),
      );
    },
    [update],
  );

  const send = (text: string, files: string[]) => {
    const conversationId = current.id;
    const userId = `${conversationId}-${Date.now()}`;
    setConversations(list =>
      list.map(item =>
        item.id === conversationId
          ? {
              ...item,
              // 最初のメッセージで、会話の名前を決める
              title: item.messages.length === 0 ? text.slice(0, 20) : item.title,
              messages: [...item.messages, { id: userId, role: "user", text, files, status: "sending" }],
            }
          : item,
      ),
    );
    startReply(conversationId, userId, text, files);
  };

  const retry = (messageId: string) => {
    const message = current.messages.find(m => m.id === messageId);
    if (!message || message.role !== "user") return;
    update(current.id, messages => setUserStatus(messages, messageId, "sending"));
    startReply(current.id, messageId, message.text, message.files);
  };

  // 生成を止める。送信中に止めたときは、返答を作らずに止めたことだけを残す。
  // 止めたときも、それまでに出た返答は読み上げていないので、一度だけ読ませる
  const stop = () => {
    const conversationId = current.id;
    clearTimeout(timers.current.get(conversationId));
    timers.current.delete(conversationId);
    const last = current.messages.at(-1);
    if (last?.role === "assistant") {
      update(conversationId, messages => setReply(messages, last.id, { status: "stopped" }));
      setAnnouncement(`${toPlainText(last.text)}\n生成を止めました`);
    } else if (last?.role === "user") {
      update(conversationId, messages => [
        ...setUserStatus(messages, last.id, "sent"),
        { id: `${last.id}-reply`, role: "assistant", text: "", status: "stopped" },
      ]);
      setAnnouncement("生成を止めました");
    }
  };

  const startNew = () => {
    const id = `${Date.now()}`;
    setConversations(list => [{ id, title: "新しい会話", messages: [] }, ...list]);
    location.hash = `#/c/${id}`;
    setDrawerOpen(false);
  };

  const last = current.messages.at(-1);
  const generating = last?.role === "user" ? last.status === "sending" : last?.status === "streaming";

  return (
    <div className="flex h-dvh flex-col">
      {/* 見本は # の後ろで会話を切り替えるので、#main に移ると会話が変わる。移動を止めて、本文にフォーカスを移す */}
      <SkipLink
        href="#main"
        onClick={e => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      />
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 md:px-6">
        {/* 768px未満では、会話の一覧を左から出すドロワーにする */}
        <div className="md:hidden">
          <Button variant="ghost" size="icon" aria-label="会話の一覧を開く" onClick={() => setDrawerOpen(true)}>
            <MenuIcon aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <div className="flex items-center font-semibold">Plain Chat</div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" aria-label={dark ? "ライトモードにする" : "ダークモードにする"} onClick={() => setTheme(dark ? "light" : "dark")}>
            {dark ? <SunIcon aria-hidden="true" className="size-4" /> : <MoonIcon aria-hidden="true" className="size-4" />}
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <nav aria-label="会話の一覧" className="hidden w-72 shrink-0 overflow-y-auto border-r p-4 md:block">
          <ConversationNav conversations={conversations} currentId={current.id} onNew={startNew} />
        </nav>
        {/* tabIndex={-1} で、本文へ移動のリンクからフォーカスを受けられるようにする */}
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
          {/* 会話を移ったら、入力中の文と添付とスクロールの位置を持ち越さない */}
          <Chat
            key={current.id}
            conversation={current}
            generating={generating}
            onSend={send}
            onStop={stop}
            onRetry={retry}
          />
          {/* 生成が終わった返答の全文を、一度だけ polite で読ませる。会話を移っても消さずに置いておく（COMPONENTS-067） */}
          <div aria-live="polite" className="sr-only">{announcement}</div>
        </main>
      </div>
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="会話の一覧" side="left">
        {/* 会話を選んだら閉じる */}
        <nav aria-label="会話の一覧" onClick={event => (event.target as Element).closest("a") && setDrawerOpen(false)}>
          <ConversationNav conversations={conversations} currentId={current.id} onNew={startNew} />
        </nav>
      </Drawer>
    </div>
  );
}
