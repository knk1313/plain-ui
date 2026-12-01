import { useEffect, useRef, useState, type ReactNode } from "react";
import { CopyIcon } from "lucide-react";
import { Button, TextLink } from "../../../components/index.js";

// 返答の本文を描く、小さな範囲の Markdown。段落、箇条書き（「- 」）、強調（**）、インラインコード（`）、
// コードブロック（```）、リンク（[文字](https://…)）だけを読む。依存パッケージは増やさない（#42 の決まったこと）。
// 生成の途中で閉じていないコードブロックは、末尾までをコードとして描く

export type Block =
  | { type: "paragraph"; lines: string[] }
  | { type: "list"; items: string[] }
  | { type: "code"; lang: string; code: string };

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```(\S*)\s*$/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++; // 閉じる ``` を飛ばす（まだ届いていなければ、末尾で終わる）
      blocks.push({ type: "code", lang: fence[1], code: code.join("\n") });
      continue;
    }
    if (line.trim() === "") {
      i++;
      continue;
    }
    if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].slice(2));
      blocks.push({ type: "list", items });
      continue;
    }
    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !/^[-*] /.test(lines[i]) && !/^```/.test(lines[i])) paragraph.push(lines[i++]);
    blocks.push({ type: "paragraph", lines: paragraph });
  }
  return blocks;
}

// インラインコード、強調、リンクを見つける。リンクは http と https だけを受け、ほかは文字のまま出す
const INLINE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    const key = `${index}`;
    if (match[1] !== undefined) {
      nodes.push(<code key={key} className="rounded-sm bg-muted px-1 font-mono text-sm">{match[1]}</code>);
    } else if (match[2] !== undefined) {
      // 強調は太さで表し、色では強調しない（docs/typography.md）
      nodes.push(<strong key={key} className="font-semibold">{match[2]}</strong>);
    } else {
      nodes.push(<TextLink key={key} href={match[4]} external>{match[3]}</TextLink>);
    }
    last = index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

// 読み上げに渡す文。記号（**、`、```）を外し、リンクは文字だけにする
export function toPlainText(source: string): string {
  return parseBlocks(source)
    .map(block => {
      if (block.type === "code") return block.code;
      const strip = (text: string) => text.replace(INLINE, (_, code, strong, label) => code ?? strong ?? label);
      if (block.type === "list") return block.items.map(strip).join("\n");
      return block.lines.map(strip).join("\n");
    })
    .join("\n");
}

// コピーの結果を出しておく時間（ミリ秒）
const COPIED_MS = 2000;

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [result, setResult] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
      setResult("コピーしました");
    } catch {
      setResult("コピーできませんでした。コードを選んでコピーしてください。");
    }
    timer.current = setTimeout(() => setResult(""), COPIED_MS);
  };

  const name = lang ? `コード（${lang}）` : "コード";
  return (
    <div className="rounded-md border bg-background">
      <div className="flex items-center gap-2 border-b py-1 pl-4 pr-1">
        <span className="text-xs text-muted-foreground">{lang || "コード"}</span>
        {/* コピーの結果は、ボタンの文言を替えずに、横の読み上げの領域で伝える（ボタンの幅を変えないため） */}
        <span role="status" className="ml-auto text-xs text-muted-foreground">{result}</span>
        {/* hover でだけ出す形にしない（INTERACTION の「hoverでしか見えない操作を作らない」） */}
        <Button variant="ghost" size="sm" aria-label={`${name}をコピーする`} onClick={copy}>
          <CopyIcon aria-hidden="true" className="size-4 text-icon" />
          コピーする
        </Button>
      </div>
      {/* 長い行は折り返さず、枠の中だけを横にスクロールする。キーボードでもスクロールできるように、フォーカスを受ける */}
      <pre tabIndex={0} role="region" aria-label={name} className="overflow-x-auto rounded-b-md p-4 font-mono text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function Markdown({ source }: { source: string }) {
  return (
    <div className="space-y-4">
      {parseBlocks(source).map((block, index) => {
        if (block.type === "code") return <CodeBlock key={index} lang={block.lang} code={block.code} />;
        if (block.type === "list") {
          return (
            <ul key={index} className="list-disc space-y-1 pl-6">
              {block.items.map((item, i) => <li key={i}>{renderInline(item)}</li>)}
            </ul>
          );
        }
        return (
          <p key={index}>
            {block.lines.map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
