import { render } from "@testing-library/react";
import { ItemRange } from "./ItemRange.js";

describe("ItemRange", () => {
  it("全体の件数と、今のページの範囲を3桁区切りで書く", () => {
    const { container } = render(<ItemRange total={1234} page={2} pageSize={50} />);
    expect(container.textContent).toBe("1,234件中 51〜100件");
  });

  it("最後のページでは、範囲の終わりを全体の件数にする", () => {
    const { container } = render(<ItemRange total={1234} page={25} pageSize={50} />);
    expect(container.textContent).toBe("1,234件中 1,201〜1,234件");
  });

  it("1ページに収まるときと、範囲の外のページでは、件数だけを書く", () => {
    expect(render(<ItemRange total={12} page={1} pageSize={50} />).container.textContent).toBe("12件");
    expect(render(<ItemRange total={0} page={1} pageSize={50} />).container.textContent).toBe("0件");
    expect(render(<ItemRange total={120} page={9} pageSize={50} />).container.textContent).toBe("120件");
  });
});
