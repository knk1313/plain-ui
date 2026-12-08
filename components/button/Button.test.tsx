import { fireEvent, render, screen } from "@testing-library/react";
import { Button } from "./Button.js";

describe("Button", () => {
  it("省いたときは secondary の type=button になる", () => {
    render(<Button>保存する</Button>);
    const button = screen.getByRole("button", { name: "保存する" });
    expect(button).toHaveProperty("type", "button");
    expect(button.className).toContain("bg-secondary");
  });

  it("danger は secondary の面に danger-text の文字で描く", () => {
    render(<Button variant="danger">ゴミ箱に移動する</Button>);
    const { className } = screen.getByRole("button");
    expect(className).toContain("bg-secondary");
    expect(className).toContain("text-danger-text");
  });

  it("muted は text-foreground を付けず、text-muted-foreground だけで描く", () => {
    render(<Button variant="muted">更新日</Button>);
    const classes = screen.getByRole("button").className.split(" ");
    expect(classes).toContain("text-muted-foreground");
    expect(classes).not.toContain("text-foreground");
  });

  it("どの大きさでも、押せる範囲を44px以上にする", () => {
    for (const size of ["sm", "md", "lg", "icon", "icon-sm"] as const) {
      const { unmount } = render(<Button size={size} aria-label="閉じる">閉じる</Button>);
      // sm は見た目を32px（h-8）にし、::after を上下に6pxずつ広げて44pxにする。
      // icon-sm は見た目を32px四方（size-8）にし、::after を上下左右に6pxずつ広げて44×44pxにする
      expect(screen.getByRole("button").className).toMatch(/min-h-11|min-h-12|size-11|h-8 .*after:-inset-y-1\.5|size-8 .*after:-inset-1\.5/);
      unmount();
    }
  });

  it("文字を text-trim の span で包む", () => {
    render(<Button>追加する</Button>);
    expect(screen.getByText("追加する").className).toBe("text-trim");
  });

  it("sm は md より見た目を小さくする", () => {
    render(<><Button size="sm">小さい</Button><Button size="md">ふつう</Button></>);
    expect(screen.getByRole("button", { name: "小さい" }).className).toContain("h-8");
    expect(screen.getByRole("button", { name: "ふつう" }).className).toContain("min-h-11");
  });

  it("pending のときは、名前を pendingLabel にし、aria-disabled と aria-busy を付け、押しても何もしない", () => {
    const onClick = vi.fn();
    render(
      <Button pending pendingLabel="保存中" onClick={onClick}>
        保存する
      </Button>,
    );
    const button = screen.getByRole("button", { name: "保存中" });
    // disabled にすると、押したボタンからフォーカスが外れる
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("pending のときは、フォームを送信しない", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" pending pendingLabel="保存中">
          保存する
        </Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "保存中" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("pending が false のときは、ふだんの文言で押せ、処理中の文言も見えないまま重ねて幅を保つ", () => {
    const onClick = vi.fn();
    render(
      <Button pending={false} pendingLabel="保存中" onClick={onClick}>
        保存する
      </Button>,
    );
    const button = screen.getByRole("button", { name: "保存する" });
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    expect(button.hasAttribute("aria-busy")).toBe(false);
    const hidden = [...button.querySelectorAll("[aria-hidden='true']")].find(element => element.textContent === "保存中");
    expect(hidden?.className).toContain("invisible");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("pending を渡さないボタンは、文言を重ねない", () => {
    render(<Button>保存する</Button>);
    expect(screen.getByRole("button").querySelector(".grid")).toBeNull();
  });

  it("disabled は aria-disabled で描き、フォーカスは止まるが、押しても何もしない", () => {
    const onClick = vi.fn();
    render(
      <>
        <Button disabled aria-describedby="share-help" onClick={onClick}>
          共有する
        </Button>
        <p id="share-help">共有するには、編集の権限が必要です。</p>
      </>,
    );
    const button = screen.getByRole("button", { name: "共有する" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-describedby")).toBe("share-help");
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("disabled のときは、フォームを送信しない", () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" disabled>
          共有する
        </Button>
      </form>,
    );
    fireEvent.click(screen.getByRole("button", { name: "共有する" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("すべての見た目と大きさの組み合わせを、役割で見つけ、押せて、その見た目と大きさのクラスが付く", () => {
    // 見た目ごとの、ほかの見た目と見分けるクラス、大きさごとの、高さを決めるクラス
    const variants = { primary: "bg-primary", secondary: "bg-secondary", ghost: "hover:bg-secondary", muted: "text-muted-foreground", danger: "text-danger-text" } as const;
    const sizes = { sm: "h-8", md: "min-h-11", lg: "min-h-12", icon: "size-11", "icon-sm": "size-8" } as const;
    for (const variant of Object.keys(variants) as (keyof typeof variants)[]) {
      for (const size of Object.keys(sizes) as (keyof typeof sizes)[]) {
        const onClick = vi.fn();
        const name = `${variant}-${size}`;
        const { unmount } = render(<Button variant={variant} size={size} aria-label={name} onClick={onClick}>操作</Button>);
        const button = screen.getByRole("button", { name });
        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledOnce();
        expect(button.className).toContain(variants[variant]);
        expect(button.className).toContain(sizes[size]);
        unmount();
      }
    }
  });

  it("disabled と pending を同時に渡しても、処理中の名前で、押せない状態のまま、押しても何もしない", () => {
    const onClick = vi.fn();
    render(
      <Button disabled pending pendingLabel="保存中" onClick={onClick}>
        保存する
      </Button>,
    );
    const button = screen.getByRole("button", { name: "保存中" });
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("pending で pendingLabel を省いたときは、「処理中」を名前にする", () => {
    render(<Button pending>保存する</Button>);
    expect(screen.getByRole("button", { name: "処理中" })).toBeTruthy();
  });

  it("disabled のとき、aria-disabled=false を渡しても、押せない状態を上書きさせない", () => {
    const onClick = vi.fn();
    render(<Button disabled aria-disabled={false} onClick={onClick}>共有する</Button>);
    const button = screen.getByRole("button", { name: "共有する" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("アイコンだけのボタンに pending を渡しても、文字を重ねず、大きさを変えない", () => {
    render(
      <Button size="icon" variant="ghost" aria-label="フォルダを選ぶ" pending>
        <span aria-hidden="true">📁</span>
      </Button>,
    );
    // 名前は aria-label のままで、pendingLabel（「処理中」）に変わらない
    const button = screen.getByRole("button", { name: "フォルダを選ぶ" });
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.className).toContain("size-11");
    // 2つの文言を重ねる .grid は、アイコンだけのボタンには要らない
    expect(button.querySelector(".grid")).toBeNull();
    // pendingLabel は見えない文字として残る
    const hiddenLabel = screen.getByText("処理中");
    expect(hiddenLabel.className).toContain("sr-only");
  });

  it("アイコンだけのボタンの pending が false のときは、ふだんどおりアイコンを描く", () => {
    render(
      <Button size="icon-sm" variant="ghost" aria-label="閉じる" pending={false}>
        <span aria-hidden="true">✕</span>
      </Button>,
    );
    const button = screen.getByRole("button", { name: "閉じる" });
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.hasAttribute("aria-disabled")).toBe(false);
    expect(screen.queryByText("処理中")).toBeNull();
  });

  it("ひどく長い文言でも、名前をそのまま持つ", () => {
    const long = "とても長い名前のドキュメントを、チームのメンバー全員と共有して、あとから編集できるようにする".repeat(3);
    render(<Button>{long}</Button>);
    expect(screen.getByRole("button", { name: long })).toBeTruthy();
  });
});
