import type { Meta, StoryObj } from "@storybook/react-vite";
import { App } from "../src/App.js";
import { initialConversations, type Conversation } from "../src/data.js";

// 見本のページ（チャットアプリ）の会話の画面。playground/chat/src/ の App をそのまま描く。
// 開く会話は parameters の hash（URL の # の後ろの /c/<会話のid>）で決める。
// 送信中と生成中は、返答を足すタイマーを動かさずに止めた画面にするため、その状態のメッセージを持つ会話を、App の initial で渡す
const meta = {
  title: "見本のページ/チャット/会話",
  component: App,
  // 画面全体を描くので、ストーリーの周りの余白を外す
  parameters: { padding: false, hash: "/c/3" },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

const question = "週次の定例の議事録を、読みやすくするこつを教えてください。";

// 見本のデータの会話の一覧の先頭に、指定した状態の会話を足す
function withConversation(conversation: Omit<Conversation, "id">): Conversation[] {
  return [{ id: "story", ...conversation }, ...initialConversations];
}

export const Empty: Story = {
  name: "空の会話",
  parameters: { hash: "/c/1" },
};

// 送ってから、返答を作り始めるまで。メッセージの下に「送信中」を、入力欄の上に「返答を生成しています」を出し、送信のボタンを「生成を止める」に替える
export const Sending: Story = {
  name: "送信中",
  parameters: { hash: "/c/story" },
  args: {
    initial: withConversation({
      title: "議事録のこつ",
      messages: [{ id: "story-1", role: "user", text: question, files: [], status: "sending" }],
    }),
  },
};

// 返答を少しずつ足している途中。途中の文は aria-busy で、まだ増えることを伝える
export const Generating: Story = {
  name: "生成中",
  parameters: { hash: "/c/story" },
  args: {
    initial: withConversation({
      title: "議事録のこつ",
      messages: [
        { id: "story-1", role: "user", text: question, files: [], status: "sent" },
        { id: "story-1-reply", role: "assistant", text: "議事録の書き方は、**決まったこと**と**次にすること**を先に書くと、後から読む人が", status: "streaming" },
      ],
    }),
  },
};

// 途中で止めた返答と、送れなかったメッセージ。送れなかった文は消さずに残し、その場で送り直せる
export const Failed: Story = {
  name: "失敗と再送",
  parameters: { hash: "/c/2" },
};

// 長い返答（見出し、箇条書き、コード）と、続けたやり取り
export const Long: Story = {
  name: "長いメッセージ",
  parameters: { hash: "/c/3" },
};
