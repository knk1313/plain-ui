import { LinkButton } from "../../../components/index.js";
import pkg from "../../../package.json";

// 公開するサイトのランディングページ（#164）。名前と一言の説明、リンクだけを置く

// npm のリンクは、配布してから出す。package.json が private の間は、npm に載っておらず、リンクの先が見つからないページになる。
// 公開できる形にした package.json には private がないので、型の上でも省けるものとして読む
const unpublished = (pkg as { private?: boolean }).private === true;
const links = [
  { label: "Storybook", href: `${import.meta.env.BASE_URL}storybook/` },
  { label: "GitHub", href: "https://github.com/knk1313/plain-ui" },
  ...(unpublished ? [] : [{ label: "npm", href: `https://www.npmjs.com/package/${pkg.name}` }]),
  { label: "ドキュメント", href: "https://github.com/knk1313/plain-ui/tree/main/docs" },
];

export function App() {
  return (
    <main className="space-y-4 p-4 md:p-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold leading-normal">Plain UI</h1>
        <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
          白黒を基本にした、静かな画面を作るための、デザインの決まり、トークン、Reactの部品です。
        </p>
      </div>
      <nav aria-label="Plain UIのリンク">
        <ul className="flex flex-wrap gap-2">
          {links.map(link => (
            <li key={link.label}>
              <LinkButton href={link.href}>{link.label}</LinkButton>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
