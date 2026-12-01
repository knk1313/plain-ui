import { useState } from "react";
import {
  Field,
  LinkButton,
  Segment,
  SegmentedControl,
  Select,
  TextLink,
} from "../../../components/index.js";
import { Dashboard } from "./Dashboard.js";
import { screenHref, screens } from "./data.js";
import { accents, useAppearance, type Accent } from "./theme.js";
import pkg from "../../../package.json";

// 公開するサイトのランディングページ（#164）。名前と一言の説明、リンク、表示の切り替えを上に置き、
// その下に、Plain UI の部品で組んだカードを格子に並べる（Dashboard.tsx）

// npm のリンクは、配布してから出す。package.json が private の間は、npm に載っておらず、リンクの先が見つからないページになる。
// 公開できる形にした package.json には private がないので、型の上でも省けるものとして読む
const unpublished = (pkg as { private?: boolean }).private === true;
const links = [
  { label: "Storybook", href: `${import.meta.env.BASE_URL}storybook/` },
  { label: "GitHub", href: "https://github.com/knk1313/plain-ui" },
  ...(unpublished ? [] : [{ label: "npm", href: `https://www.npmjs.com/package/${pkg.name}` }]),
  { label: "ドキュメント", href: "https://github.com/knk1313/plain-ui/tree/main/docs" },
];

// モードとアクセントの色の切り替え。どちらも、押した時点でページ全体に反映する
function Appearance() {
  const { dark, setDark, accent, setAccent } = useAppearance();
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="space-y-2">
        <p id="theme-label" className="text-sm font-medium leading-tight">
          モード
        </p>
        <SegmentedControl aria-labelledby="theme-label" value={dark ? "dark" : "light"} onChange={value => setDark(value === "dark")}>
          <Segment value="light">ライト</Segment>
          <Segment value="dark">ダーク</Segment>
        </SegmentedControl>
      </div>
      <Field id="accent" label="アクセントの色">
        <Select value={accent} onChange={event => setAccent(event.target.value as Accent)}>
          {accents.map(item => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

export function App() {
  // 見本のカードの「今」。知らせの経過時間と、タスクの期限の基準にし、期限のカードで始めに選んでおく日にする
  const [now] = useState(() => new Date());
  return (
    <main className="space-y-8 p-4 md:p-6">
      <section className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-4">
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
        </div>
        <Appearance />
      </section>
      <section aria-labelledby="examples" className="space-y-4">
        <div className="space-y-2">
          <h2 id="examples" className="text-xl font-semibold leading-normal">
            部品で組んだ見本
          </h2>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
            どのカードも、Plain UIの部品をそのまま並べています。カードの下のリンクから、その部品の
            <TextLink href={`${import.meta.env.BASE_URL}storybook/`}>Storybook</TextLink>
            を開けます。
          </p>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
            部品で組んだ画面の見本：
            {screens.map((item, i) => (
              <span key={item.hash}>
                {i > 0 && "、"}
                <TextLink href={screenHref(item.hash)}>{item.name}</TextLink>
              </span>
            ))}
          </p>
        </div>
        <Dashboard now={now} />
      </section>
    </main>
  );
}
