import type { Meta, StoryObj } from "@storybook/react-vite";
import { WebSearchResults, type WebSearchResult } from "./WebSearchResults.js";

const results: WebSearchResult[] = [
  { title: "メーターの使い方", url: "https://example.com/docs/meter", site: "Plain UI のドキュメント" },
  { title: "meter 要素", url: "https://example.org/html/meter", site: "example.org" },
  { title: "進み具合と量の示し方の違い", url: "https://example.net/articles/progress-and-meter", site: "UI の設計のノート" },
];

const meta = {
  title: "ブロック/WebSearchResults",
  component: WebSearchResults,
  args: { queries: ["Plain UI メーター", "meter 要素 progress 違い"], results },
  decorators: [Story => <div className="max-w-xl">{Story()}</div>],
} satisfies Meta<typeof WebSearchResults>;

export default meta;
type Story = StoryObj<typeof meta>;

// 既定はたたんでおき、閉じた行に件数を書く
export const Default: Story = { name: "たたんだ状態" };

// 開いた状態。検索した言葉と、見つけたページの題とサイトの名前を並べる
export const Opened: Story = {
  name: "開いた状態",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText(/件のページを見つけました/));
  },
};

// 検索している間は、スピナーと「検索しています」を書く
export const Searching: Story = {
  name: "検索している",
  args: { searching: true, queries: ["Plain UI メーター"], results: [] },
};

export const NoResults: Story = {
  name: "見つからなかった",
  args: { queries: ["存在しない部品の名前"], results: [] },
};

// 返答の上に置く
export const WithReply: Story = {
  name: "返答の上に置く",
  render: args => (
    <article className="space-y-2 text-base leading-relaxed">
      <WebSearchResults {...args} />
      <p>範囲の中の今の量にはメーターを、処理の進み具合にはプログレスを使います。</p>
    </article>
  ),
};
