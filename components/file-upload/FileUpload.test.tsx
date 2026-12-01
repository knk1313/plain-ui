import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { FileUpload, type FileUploadItem, type FileUploadProps } from "./index.js";
import { formatFileSize } from "./fileSize.js";

function sampleFile(name: string, size: number, type: string): File {
  const file = new File([""], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

const pdf = sampleFile("報告書.pdf", 1_342_177, "application/pdf");
const png = sampleFile("構成図.png", 524_288, "image/png");
const mov = sampleFile("録画.mov", 1024, "video/quicktime");
const large = sampleFile("契約書.pdf", 25 * 1024 * 1024, "application/pdf");

type Props = Partial<Omit<FileUploadProps, "value" | "onChange">> & { initial?: FileUploadItem[]; onChange?: (value: FileUploadItem[]) => void };

function Stateful({ initial = [], onChange, ...props }: Props) {
  const [value, setValue] = useState(initial);
  return (
    <FileUpload
      {...({
        legend: "添付ファイル",
        ...props,
        value,
        onChange: (next: FileUploadItem[]) => {
          setValue(next);
          onChange?.(next);
        },
      } as FileUploadProps)}
    />
  );
}

const fileInput = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="file"]')!;
const choose = (container: HTMLElement, files: File[]) => fireEvent.change(fileInput(container), { target: { files } });
const selectButton = () => screen.getByRole("button", { name: "ファイルを選択する" });
const names = () => screen.queryAllByRole("listitem").map(item => item.querySelector("span.truncate")?.textContent);

describe("FileUpload", () => {
  it("fieldset と legend で名前を付け、ファイルを選ぶボタンからネイティブの input を開く", () => {
    const { container } = render(<Stateful description="PDFのファイルを添付できます。" />);
    expect(screen.getByRole("group", { name: "添付ファイル" }).tagName).toBe("FIELDSET");
    const input = fileInput(container);
    expect(input.hidden).toBe(true);
    const click = vi.spyOn(input, "click").mockImplementation(() => {});
    fireEvent.click(selectButton());
    expect(click).toHaveBeenCalledTimes(1);
    // 補足の説明をボタンから指す
    const description = document.getElementById(selectButton().getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toBe("PDFのファイルを添付できます。");
  });

  it("accept と、maxFiles が1でなければ multiple を input に渡す", () => {
    const { container, rerender } = render(<FileUpload legend="添付ファイル" value={[]} onChange={() => {}} accept=".pdf" acceptLabel="PDF" />);
    expect(fileInput(container).accept).toBe(".pdf");
    expect(fileInput(container).multiple).toBe(true);
    rerender(<FileUpload legend="添付ファイル" value={[]} onChange={() => {}} maxFiles={1} />);
    expect(fileInput(container).multiple).toBe(false);
  });

  it("選んだファイルを一覧に足し、名前と大きさを出し、足したことを読み上げる", () => {
    const onChange = vi.fn();
    const { container } = render(<Stateful onChange={onChange} />);
    choose(container, [pdf, png]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].map((item: FileUploadItem) => item.file)).toEqual([pdf, png]);
    expect(screen.getByRole("list", { name: "選んだファイル" })).toBeTruthy();
    expect(names()).toEqual(["報告書.pdf", "構成図.png"]);
    expect(screen.getByText("1.3 MB")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("2個のファイルを追加しました。");
    // 同じファイルを選び直せるように、input は空に戻す
    expect(fileInput(container).value).toBe("");
  });

  it("名前が同じファイルも、別の件として id で見分ける", () => {
    const onChange = vi.fn();
    const { container } = render(<Stateful onChange={onChange} />);
    choose(container, [pdf]);
    choose(container, [pdf]);
    const [first, second] = onChange.mock.calls[1][0] as FileUploadItem[];
    expect(first.id).not.toBe(second.id);
  });

  it("種類と大きさが合わないファイルは足さず、どう直せばよいかをボタンから指す", () => {
    const onChange = vi.fn();
    const { container } = render(<Stateful onChange={onChange} accept=".pdf,image/*" acceptLabel="PDFか画像" maxSize={10 * 1024 * 1024} />);
    choose(container, [mov, large, png]);
    expect(onChange.mock.calls[0][0].map((item: FileUploadItem) => item.file)).toEqual([png]);
    expect(screen.getByText("「録画.mov」は追加できませんでした。PDFか画像のファイルを選択してください。")).toBeTruthy();
    expect(screen.getByText("「契約書.pdf」は追加できませんでした。10 MB以下のファイルを選択してください。")).toBeTruthy();
    const errorId = selectButton().getAttribute("aria-describedby");
    expect(document.getElementById(errorId ?? "")?.textContent).toContain("「録画.mov」は追加できませんでした。");
  });

  it("2個以上が合わないときは、1個目の名前と残りの数で書く", () => {
    const { container } = render(<Stateful accept=".pdf" acceptLabel="PDF" />);
    choose(container, [mov, png]);
    expect(screen.getByText("「録画.mov」ほか1個は追加できませんでした。PDFのファイルを選択してください。")).toBeTruthy();
  });

  it("数の上限を超えるときは、まとめて足さず、あと何個選べるかを書く", () => {
    const onChange = vi.fn();
    const { container } = render(<Stateful onChange={onChange} maxFiles={2} initial={[{ id: "a", file: pdf }]} />);
    choose(container, [png, pdf]);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("ファイルは2個まで添付できます。あと1個まで選択してください。")).toBeTruthy();
    // 合うファイルを選び直すと、エラーを消す
    choose(container, [png]);
    expect(names()).toEqual(["報告書.pdf", "構成図.png"]);
    expect(screen.queryByText(/2個まで添付できます/)).toBeNull();
    choose(container, [mov]);
    expect(screen.getByText("ファイルは2個まで添付できます。追加するには、選んだファイルを取り消してください。")).toBeTruthy();
  });

  it("maxFiles が1のときは、選び直すと入れ替える", () => {
    const { container } = render(<Stateful maxFiles={1} initial={[{ id: "a", file: pdf }]} />);
    choose(container, [png]);
    expect(names()).toEqual(["構成図.png"]);
  });

  it("ドラッグして落としたファイルも、同じ条件で確かめて足す。ドラッグしている間は枠の色を変える", () => {
    const { container } = render(<Stateful accept=".pdf" acceptLabel="PDF" />);
    const zone = fileInput(container).parentElement!;
    const dataTransfer = { files: [pdf, mov], types: ["Files"], dropEffect: "none" };
    fireEvent.dragEnter(zone, { dataTransfer });
    expect(zone.className).toContain("border-primary");
    fireEvent.dragOver(zone, { dataTransfer });
    expect(dataTransfer.dropEffect).toBe("copy");
    fireEvent.drop(zone, { dataTransfer });
    expect(zone.className).not.toContain("border-primary");
    expect(names()).toEqual(["報告書.pdf"]);
    expect(screen.getByText("「録画.mov」は追加できませんでした。PDFのファイルを選択してください。")).toBeTruthy();
  });

  it("ファイルではないもの（選んだ文字など）のドラッグには反応しない", () => {
    const { container } = render(<Stateful />);
    const zone = fileInput(container).parentElement!;
    fireEvent.dragEnter(zone, { dataTransfer: { files: [], types: ["text/plain"] } });
    expect(zone.className).not.toContain("border-primary");
  });

  it("disabled のときは、ボタンを aria-disabled にしてフォーカスを残し、選ぶ窓を開かず、落としたファイルも取り消しも受けない", () => {
    const onChange = vi.fn();
    const { container } = render(
      <Stateful disabled description="承認の後は、添付ファイルを変えられません。" initial={[{ id: "a", file: pdf }]} onChange={onChange} />,
    );
    const group = screen.getByRole("group", { name: "添付ファイル" });
    expect(group.getAttribute("aria-disabled")).toBe("true");
    // disabled の属性ではなく aria-disabled にし、押せない理由をボタンから指す
    expect(group.hasAttribute("disabled")).toBe(false);
    expect(selectButton().getAttribute("aria-disabled")).toBe("true");
    expect(selectButton().hasAttribute("disabled")).toBe(false);
    expect(document.getElementById(selectButton().getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "承認の後は、添付ファイルを変えられません。",
    );
    const click = vi.spyOn(fileInput(container), "click").mockImplementation(() => {});
    fireEvent.click(selectButton());
    expect(click).not.toHaveBeenCalled();

    const zone = fileInput(container).parentElement!;
    const dataTransfer = { files: [png], types: ["Files"], dropEffect: "copy" };
    fireEvent.dragEnter(zone, { dataTransfer });
    expect(zone.className).not.toContain("border-primary");
    expect(zone.className).toContain("cursor-not-allowed");
    // 既定の振る舞い（ブラウザがファイルを開く）は止め、落とせないことを示す
    expect(fireEvent.dragOver(zone, { dataTransfer })).toBe(false);
    expect(dataTransfer.dropEffect).toBe("none");
    fireEvent.drop(zone, { dataTransfer });

    const remove = screen.getByRole("button", { name: "「報告書.pdf」の選択を取り消す" });
    expect(remove.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(remove);
    expect(onChange).not.toHaveBeenCalled();
    expect(names()).toEqual(["報告書.pdf"]);
  });

  it("取り消すと一覧から外し、次の件の取り消すボタンへ、なければ前の件へ、最後はファイルを選ぶボタンへフォーカスを移す", () => {
    const { container } = render(
      <Stateful
        initial={[
          { id: "a", file: pdf },
          { id: "b", file: png },
          { id: "c", file: mov },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "「報告書.pdf」の選択を取り消す" }));
    expect(names()).toEqual(["構成図.png", "録画.mov"]);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "「構成図.png」の選択を取り消す" }));
    expect(screen.getByRole("status").textContent).toBe("「報告書.pdf」の選択を取り消しました。");
    fireEvent.click(screen.getByRole("button", { name: "「録画.mov」の選択を取り消す" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "「構成図.png」の選択を取り消す" }));
    fireEvent.click(screen.getByRole("button", { name: "「構成図.png」の選択を取り消す" }));
    expect(screen.queryByRole("list")).toBeNull();
    expect(document.activeElement).toBe(selectButton());
    expect(container.querySelectorAll("li")).toHaveLength(0);
  });

  it("送っている間は、割合が分かれば棒を、分からなければ「アップロード中」を出す。エラーは送っている間より優先する", () => {
    render(
      <FileUpload
        legend="添付ファイル"
        onChange={() => {}}
        value={[
          { id: "a", file: pdf, uploading: true, progress: 40 },
          { id: "b", file: png, uploading: true },
          { id: "c", file: mov, uploading: true, error: "アップロードできませんでした。もう一度アップロードしてください。" },
        ]}
      />,
    );
    expect(screen.getByRole("progressbar", { name: "「報告書.pdf」のアップロード" }).getAttribute("value")).toBe("40");
    expect(screen.getAllByText("アップロード中")).toHaveLength(1);
    const remove = screen.getByRole("button", { name: "「録画.mov」の選択を取り消す" });
    expect(document.getElementById(remove.getAttribute("aria-describedby") ?? "")?.textContent).toBe(
      "アップロードできませんでした。もう一度アップロードしてください。",
    );
    expect(screen.getByRole("button", { name: "「報告書.pdf」の選択を取り消す" }).hasAttribute("aria-describedby")).toBe(false);
  });

  it("required で「必須」と書き、使う側のエラーをボタンから指す。エラーを消すと、エラーの id を外す", () => {
    const { rerender } = render(
      <FileUpload legend="添付ファイル" value={[]} onChange={() => {}} required error="ファイルを添付してください。" description="PDFを添付できます。" />,
    );
    expect(screen.getByRole("group", { name: "添付ファイル（必須）" })).toBeTruthy();
    const ids = selectButton().getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0])?.textContent).toBe("ファイルを添付してください。");
    rerender(<FileUpload legend="添付ファイル" value={[]} onChange={() => {}} required description="PDFを添付できます。" />);
    expect(selectButton().getAttribute("aria-describedby")?.split(" ")).toHaveLength(1);
  });

  it("className は外側の fieldset に付ける", () => {
    render(<FileUpload legend="添付ファイル" value={[]} onChange={() => {}} className="mt-4" />);
    expect(screen.getByRole("group").className).toContain("mt-4");
  });
});

describe("formatFileSize", () => {
  it("1,024 ごとに単位を上げ、小数は1桁まで、数値と単位の間に半角スペースを入れる", () => {
    expect(formatFileSize(0)).toBe("0 B");
    expect(formatFileSize(1023)).toBe("1,023 B");
    expect(formatFileSize(1024)).toBe("1 KB");
    expect(formatFileSize(13_421_772)).toBe("12.8 MB");
    expect(formatFileSize(10 * 1024 * 1024)).toBe("10 MB");
  });
});
