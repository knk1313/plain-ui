// 見本のデータ。会話の一覧と、各会話のメッセージを持たせる。返答はダミーで、外の API は呼ばない

/** 自分の送ったメッセージの状態。送信中、送った後、送れなかった */
export type UserStatus = "sending" | "sent" | "failed";
/** 返答の状態。生成中、生成し終えた、途中で止めた */
export type ReplyStatus = "streaming" | "done" | "stopped";

export interface UserMessage {
  id: string;
  role: "user";
  text: string;
  /** 添付したファイルの名前 */
  files: string[];
  status: UserStatus;
}

export interface ReplyMessage {
  id: string;
  role: "assistant";
  /** 返答の本文（小さな範囲の Markdown） */
  text: string;
  status: ReplyStatus;
}

export type Message = UserMessage | ReplyMessage;

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
}

const LONG_REPLY = `議事録の書き方は、**決まったこと**と**次にすること**を先に書くと、後から読む人が迷いません。

- 決まったことは、1つずつ箇条書きにする
- 次にすることには、担当と期限を書く
- 話し合いの経緯は、決まったことの後ろに短くまとめる

会議の途中で決まらなかったことは、\`保留\` と書いて残します。次の会議で最初に確かめると、同じ話し合いを繰り返さずに済みます。

議事録をMarkdownで書くときの形の例です。

\`\`\`markdown
# 週次の定例（12月1日）

## 決まったこと
- 次のリリースは12月8日にする

## 次にすること
- 変更履歴を書く（担当：山田、期限：12月5日）
\`\`\`

書き方の決まりは、[Markdownの仕様](https://commonmark.org/) にも載っています。`;

const CODE_REPLY = `日付を「2026年12月1日」の形にする関数です。\`Intl.DateTimeFormat\` を使うと、月や日の0埋めを自分で書かずに済みます。

\`\`\`ts
export function formatDate(iso: string): string {
  const date = new Date(\`\${iso}T00:00:00+09:00\`);
  return new Intl.DateTimeFormat("ja-JP", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Tokyo" }).format(date);
}

formatDate("2026-12-01"); // "2026年12月1日"
\`\`\`

時差を付けずに \`new Date("2026-12-01")\` と書くと、UTCの0時として読まれ、日本の時刻では同じ日の9時になります。`;

export const initialConversations: Conversation[] = [
  {
    id: "3",
    title: "議事録の書き方",
    messages: [
      { id: "3-1", role: "user", text: "週次の定例の議事録を書きます。読みやすくするこつを教えてください。", files: [], status: "sent" },
      { id: "3-2", role: "assistant", text: LONG_REPLY, status: "done" },
      { id: "3-3", role: "user", text: "日付を「2026年12月1日」の形で出す関数を、TypeScriptで書いてください。", files: [], status: "sent" },
      { id: "3-4", role: "assistant", text: CODE_REPLY, status: "done" },
    ],
  },
  {
    id: "2",
    title: "リリースの手順の要約",
    messages: [
      { id: "2-1", role: "user", text: "添付したリリースの手順を、3行で要約してください。", files: ["リリースの手順.pdf"], status: "sent" },
      {
        id: "2-2",
        role: "assistant",
        text: "リリースの手順を3行にまとめます。\n\n- 版を上げてから、変更履歴を書く\n- 検査をすべて通してから、",
        status: "stopped",
      },
      { id: "2-3", role: "user", text: "変更履歴に書くことを、箇条書きで挙げてください。", files: [], status: "failed" },
    ],
  },
  { id: "1", title: "新しい会話", messages: [] },
];

// 「/」で始まるコマンド。選ぶと、入力欄の文字の先頭に差し込む
export const commands = [
  { value: "summarize", label: "/summarize", description: "これまでのやり取りを要約する" },
  { value: "translate", label: "/translate", description: "入力した文を英語に訳す" },
  { value: "table", label: "/table", description: "答えを表の形で返すように頼む" },
];

// 添付できるファイルの大きさの上限（バイト）。超えたファイルは、見本ではアップロードの失敗として示す
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// 送った文に合わせて、ダミーの返答を選ぶ
export function dummyReply(text: string, files: string[]): string {
  if (text.startsWith("/summarize")) {
    return "これまでのやり取りを要約します。\n\n- 議事録は、**決まったこと**と**次にすること**を先に書く\n- 日付は `Intl.DateTimeFormat` で「2026年12月1日」の形にする";
  }
  if (text.startsWith("/translate")) {
    return "英語に訳します。\n\n```text\nThe next release is scheduled for December 8.\n```";
  }
  if (files.length > 0) {
    return `添付した ${files.map(name => `\`${name}\``).join("、")} を読みました。\n\nこの見本では返答はダミーのため、ファイルの中身は読んでいません。中身について聞きたいことを、続けて入力してください。`;
  }
  return `「${text.slice(0, 40)}」について答えます。\n\nこの見本の返答はダミーです。少しずつ表示される様子と、**生成を止める**の操作を確かめられるように、長めの文を返します。\n\n- 生成中は、入力欄の上に「返答を生成しています」と出る\n- 生成中に上へスクロールすると、追いかけるのをやめる\n- 「最新のメッセージへ」を押すと、一番下に戻る\n\n返答の中のコードは、等幅の書体で色分けせずに出し、コピーのボタンを付けます。\n\n\`\`\`ts\nconst reply = await send(message);\n\`\`\``;
}
