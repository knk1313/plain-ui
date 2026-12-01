import { useRef, useState } from "react";
import { MessageSquareIcon } from "lucide-react";
import { Banner, Button, Composer } from "../../../components/index.js";
import { assistant, suggestions } from "./data.js";

// チャットの始めの画面。見出しと入力欄を真ん中に置き、入力欄の下に話題の候補を並べる。
// 候補を押すと、その文を入力欄に入れてフォーカスを移す。すぐには送らず、書き足してから送れるようにする。
// 送った後の会話の画面は、見本のページのチャットアプリ（playground/chat/）で示すので、ここでは作らない
export function ChatStart() {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 py-4 md:py-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">何について話しますか</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          {assistant.name}が、ワークスペースのドキュメントとタスクを読んで答えます。
        </p>
      </div>
      {sent && <Banner variant="info">見本のため、送った後の画面はありません。</Banner>}
      <Composer
        ref={inputRef}
        aria-label="メッセージ"
        placeholder="メッセージを入力"
        value={message}
        onChange={setMessage}
        onSubmit={() => {
          setSent(true);
          setMessage("");
        }}
      />
      <section aria-labelledby="suggestions" className="space-y-2">
        <h2 id="suggestions" className="text-sm font-medium leading-tight text-muted-foreground">
          話題の候補
        </h2>
        <ul className="flex flex-wrap gap-2">
          {suggestions.map(text => (
            <li key={text}>
              <Button
                onClick={() => {
                  setMessage(text);
                  inputRef.current?.focus();
                }}
              >
                <MessageSquareIcon aria-hidden="true" className="size-4 text-secondary-icon" />
                {text}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
