import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { FilePlusIcon, SearchIcon } from "lucide-react";
import { Button } from "../button/Button.js";
import { CommandPalette, useCommandPaletteShortcut, type CommandPaletteItem } from "./CommandPalette.js";

const meta = {
  title: "ダイアログ/CommandPalette",
  component: CommandPalette,
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

// 見本の画面。パレットの項目は、どれも画面の目に見える場所（ボタンやナビゲーション）にも置く（COMPONENTS-043）。
// パレットを開くボタンも画面に置き、ショートカットを添える（COMPONENTS-044）
function Example() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const shortcut = useCommandPaletteShortcut(() => setOpen(true));
  const create = () => setMessage("ドキュメントを作成するを選びました。");

  // 項目に表示するショートカットは、使う側で登録する
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!e.ctrlKey || !e.altKey || e.code !== "KeyN") return;
      e.preventDefault();
      create();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const items: CommandPaletteItem[] = [
    { id: "create", group: "操作", label: "ドキュメントを作成する", keywords: ["新規", "new"], shortcut: "Ctrl+Alt+N", onSelect: create },
    { id: "upload", group: "操作", label: "ファイルをアップロードする", keywords: ["upload"], onSelect: () => setMessage("ファイルをアップロードするを選びました。") },
    { id: "documents", group: "画面", label: "ドキュメントを開く", onSelect: () => setMessage("ドキュメントを開くを選びました。") },
    { id: "trash", group: "画面", label: "ゴミ箱を開く", onSelect: () => setMessage("ゴミ箱を開くを選びました。") },
    { id: "workspace", group: "画面", label: "ワークスペースの設定を開く", keywords: ["settings"], onSelect: () => setMessage("ワークスペースの設定を開くを選びました。") },
    { id: "account", group: "画面", label: "アカウントの設定を開く", keywords: ["settings", "プロフィール"], onSelect: () => setMessage("アカウントの設定を開くを選びました。") },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button aria-keyshortcuts={shortcut.ariaKeyShortcuts} onClick={() => setOpen(true)}>
          <SearchIcon aria-hidden="true" className="size-4 text-icon" />
          操作や画面を検索
          <kbd className="font-sans text-sm text-muted-foreground">{shortcut.label}</kbd>
        </Button>
        <Button aria-keyshortcuts="Control+Alt+N" onClick={create}>
          <FilePlusIcon aria-hidden="true" className="size-4 text-icon" />
          ドキュメントを作成する
        </Button>
      </div>
      <p role="status" className="text-sm">{message}</p>
      <CommandPalette open={open} onClose={() => setOpen(false)} items={items} placeholder="ゴミ箱" />
    </div>
  );
}

export const Default: Story = {
  name: "既定",
  args: { open: false, onClose: () => {}, items: [] },
  render: () => <Example />,
};

// 開いた状態を見る（スクリーンショットにも使う）。開くボタンを押して開く
export const Opened: Story = {
  ...Default,
  name: "開いた状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /操作や画面を検索/ }));
  },
};

export const Filtered: Story = {
  ...Default,
  name: "入力して絞った状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /操作や画面を検索/ }));
    await userEvent.keyboard("設定");
  },
};

export const Empty: Story = {
  ...Default,
  name: "0件",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /操作や画面を検索/ }));
    await userEvent.keyboard("印刷");
  },
};
