import { render, screen } from "@testing-library/react";
import { Button } from "../button/Button.js";
import { ActionRow } from "./ActionRow.js";

// 並びが実際に変わるかは、描いて確かめる（.storybook/e2e/alignment.spec.ts）
describe("ActionRow", () => {
  it("見出しを先に、操作を後に置き、見出しの要素をそのまま残す", () => {
    render(
      <ActionRow actions={<Button>共有する</Button>}>
        <h2>議事録</h2>
      </ActionRow>,
    );
    const heading = screen.getByRole("heading", { level: 2, name: "議事録" });
    const button = screen.getByRole("button", { name: "共有する" });
    expect(heading.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("操作を2つ以上置くと、渡した順に並べる", () => {
    render(
      <ActionRow actions={<><Button>複製する</Button><Button>共有する</Button></>}>議事録</ActionRow>,
    );
    expect(screen.getAllByRole("button").map(button => button.textContent)).toEqual(["複製する", "共有する"]);
  });

  it("className は外側の要素に足し、並べ方のクラスを残す", () => {
    const { container } = render(<ActionRow className="mb-4" actions={<Button>共有する</Button>}>議事録</ActionRow>);
    const row = container.firstElementChild!;
    expect(row.classList.contains("mb-4")).toBe(true);
    expect(row.classList.contains("flex-wrap")).toBe(true);
  });
});
