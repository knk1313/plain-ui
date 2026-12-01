import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { FileUpload, type FileUploadItem, type FileUploadProps } from "./FileUpload.js";

// 見本のファイル。中身は使わないので、大きさだけを合わせる
function sampleFile(name: string, size: number, type: string): File {
  const file = new File([""], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

const report = sampleFile("2026年度の事業計画.pdf", 1_342_177, "application/pdf");
const diagram = sampleFile("構成図.png", 524_288, "image/png");
const minutes = sampleFile("週次の定例の議事録（11月24日の分、追記あり、最終版）.pdf", 13_421_772, "application/pdf");

// ストーリーで切り替える props。accept と acceptLabel の組を型で求める形は、Storybook の args の型と合わないので、平らにして渡す
interface StoryArgs {
  legend: string;
  accept?: string;
  acceptLabel?: string;
  maxSize?: number;
  maxFiles?: number;
  required?: boolean;
  error?: string;
  description?: string;
  disabled?: boolean;
  /** 初めに選んであるファイル */
  initial?: FileUploadItem[];
}

// 一覧は使う側が持つ。見本でも、選んだファイルを state に入れて渡す
function Stateful({ initial = [], ...props }: StoryArgs) {
  const [value, setValue] = useState(initial);
  return <FileUpload {...({ ...props, value, onChange: setValue } as FileUploadProps)} />;
}

const meta = {
  title: "操作と入力/FileUpload",
  component: Stateful,
  args: {
    legend: "添付ファイル",
    accept: ".pdf,.png",
    acceptLabel: "PDFかPNG",
    maxSize: 10 * 1024 * 1024,
    maxFiles: 5,
    description: "PDFかPNGのファイルを、1個10 MBまで、5個まで添付できます。",
  },
  decorators: [Story => <div className="w-full max-w-lg">{Story()}</div>],
} satisfies Meta<typeof Stateful>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "選ぶ前" };

export const WithFiles: Story = {
  name: "選んだファイルの一覧",
  args: {
    initial: [
      { id: "report", file: report },
      { id: "diagram", file: diagram },
      { id: "minutes", file: minutes },
    ],
  },
};

export const Uploading: Story = {
  name: "送っている間と失敗",
  args: {
    initial: [
      { id: "report", file: report, uploading: true, progress: 64 },
      { id: "diagram", file: diagram, uploading: true },
      { id: "minutes", file: minutes, error: "アップロードできませんでした。時間をおいてもう一度アップロードしてください。" },
    ],
  },
};

// 押せない状態。押せない理由を description に書き、ボタンから指す
export const Disabled: Story = {
  name: "押せない",
  args: {
    disabled: true,
    description: "承認の依頼を出した後は、添付ファイルを変えられません。変えるには、依頼を取り下げてください。",
    initial: [{ id: "report", file: report }],
  },
};

export const Required: Story = {
  name: "必須の項目のエラー",
  args: { required: true, error: "ファイルを添付してください。" },
};

export const Single: Story = {
  name: "1個だけ選ぶ",
  args: {
    legend: "プロフィールの画像",
    accept: "image/png,image/jpeg",
    acceptLabel: "PNGかJPEG",
    maxSize: 2 * 1024 * 1024,
    maxFiles: 1,
    description: "PNGかJPEGの画像を、2 MBまで添付できます。選び直すと入れ替わります。",
    initial: [{ id: "avatar", file: sampleFile("プロフィール.png", 204_800, "image/png") }],
  },
};

export const Rejected: Story = {
  name: "種類と大きさが合わないファイルを選んだ",
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) return;
    const data = new DataTransfer();
    data.items.add(new File([""], "打ち合わせの録画.mov", { type: "video/quicktime" }));
    data.items.add(sampleFile("スキャンした契約書.pdf", 25 * 1024 * 1024, "application/pdf"));
    input.files = data.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  },
};

export const Dragging: Story = {
  name: "ファイルをドラッグしている間",
  play: async ({ canvasElement }) => {
    const zone = canvasElement.querySelector('input[type="file"]')?.parentElement;
    const data = new DataTransfer();
    data.items.add(new File([""], "構成図.png", { type: "image/png" }));
    zone?.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer: data }));
  },
};
