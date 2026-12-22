# Viewpoints 2.8 to 2.14: conventions, behavior, and named rules

## 2.8 Conventions: are file placement and exports consistent?

- Does `components/<部品名のケバブケース>/` (component name in kebab case) contain the body (`<Name>.tsx`), `index.ts`, story (`<Name>.stories.tsx`), and test (`<Name>.test.tsx`)?
- Is `index.ts` of the form `export * from "./<Name>.js";`? Do relative `import`s end in `.js` (without it, consumers of the built `dist/` cannot load them)?
- Was a new component added to `components/index.ts`?
- Are a new component's rules written in `docs/components/<部品のディレクトリ名>.md` (component directory name), with one line added to the list in the index `docs/components.md` (how to add: the index's 「部品のドキュメントを足すとき」)?
- Is the story `title` of the form `<分類>/<Name>`, with the category (`<分類>`) equal to the heading of the document holding that component's rules (the `.storybook/` row in `README.md`)? Use a `docs/components.md` heading (`操作と入力`, `通知と状態`, `まとめ方と切り替え`, `表`, and so on), or `ナビゲーション` for components in `docs/navigation.md`. Do per-state stories have a Japanese `name`?
- Are code comments and docstrings in Japanese? Are props described with `/** */`?

## 2.9 Dependencies and bundle: are consumers burdened with extras?

- Was anything added to `dependencies`? If so, is the reason written in the PR? React and Tailwind belong in `peerDependencies`
- Are icons loaded one by one with named `import`s (avoid `import * as Icons` and dynamic lookup by name)?
- Are exports named `export`s? Is `export default` unused?
- Do `files` and `exports` in `package.json` include everything consumers read? Verify with `pnpm check:package`

## 2.10 Backward compatibility: does current usage keep working?

- Were existing prop, variant, or size names removed or changed in meaning?
- Were defaults changed (`secondary` when `variant` is omitted, `button` when `type` is omitted, and so on)?
- Was the visual size changed (the height per `size` is set in the props table in `docs/components/props.md`)?
- For a breaking change, do the `LOG.md` entry and the PR say how consumers should fix their code?

## 2.11 Input handling: does any possible combination of values break it?

- Do empty strings, empty arrays, long strings, or omitted optional props cause crashes or broken layout? With long strings, are the no-wrap rules for table headers, badges, and button text kept (`docs/layout/mobile.md`, `docs/layout/alignment.md`)?
- Can combinations such as `disabled` with busy (`aria-busy`), or selected with disabled, leave it pressable or visually contradictory?
- Is misuse that types can prevent prevented by types? Is misuse they cannot prevent (such as an icon-only button without a name) reported by a development-time `console.warn`, once and not on every render (the form in `Button`)?

## 2.12 Side effects: is rendering pure?

- Are classes assembled purely during render?
- Does a `useEffect` write to the DOM directly or change global state? If so, is there cleanup?

## 2.13 Accessibility and interaction: usable by keyboard and assistive technology?

References: `docs/a11y.md`, the `docs/interaction/` files (index `docs/interaction.md`), `docs/layout/hit-area.md` (hit area).

- Are pressable elements `button` or `a`? Is there no `onClick` on a `div`? Actions are buttons; page navigation is links
- Could a `button` without `type` submit a form (`Button` defaults to `type="button"`)?
- Is the hit area at least 44×44px? If it looks smaller, is it extended with an invisible area?
- Is the focus indicator not removed, and no positive `tabIndex` used?
- Are states (sort direction, open/closed, current page, error) conveyed with `aria-sort`, `aria-expanded`, `aria-current`, `aria-invalid`, and `aria-describedby`? Is ARIA not overused?
- Are the error's `aria-invalid` and `aria-describedby` added and removed at the timings (when to validate, when to clear) in `docs/form/validation-timing.md`, `docs/form/clearing-errors.md`, and `docs/form/error-announcement.md`?
- Is list page navigation links, not buttons (`docs/list/paging.md`)?
- For a list with search, filtering, or bulk actions above it, are the `docs/list/` rules reached from the index `docs/list.md` kept? Is the URL replaced, not pushed to history, on each search term change (`LIST-005`)? Are applied filters shown as chips above the list, not only inside a popover, and removable from there (`LIST-006`)? Does the header checkbox select only the current page, with selecting all as a separate action (`LIST-007`)? Does the title of the confirmation dialog for a bulk destructive action state the count (`LIST-008`)? Is the page size the same across screens, with options of 25, 50, and 100 and a default of 50 (`LIST-009`)?
- Do icons that mean the same as their label have `aria-hidden="true"`? Are icon color and size set with classes (`docs/icon.md`)?
- Does motion account for `motion-reduce:`?

## 2.14 Documented prohibitions: is each named rule kept?

Reference: `docs/rules.md`.

- Sort the prohibitions in the documents read in "1. Gather the premises" of SKILL.md by the check in the `` 決まり：`<名前>`、検査：<検査> `` (rule name, check) line right under each heading, and verify as follows
  - `` `review` ``: compare each against the diff
  - `なし`, `なし（lint の予定）` (none; lint planned): no check command exists yet, so compare each against the diff as with `review`
  - A command name such as `` `check:tokens` ``: do not compare; confirm from the command results in "4. Run the checks" of SKILL.md. If the command is not in the list in "4.", run it too
- If a prohibition heading lacks the name-and-check line, report it as 「直す」 (`RULES-005` in `docs/rules.md`). Also report a check naming a command that is not in the `scripts` of `package.json` (`RULES-006`)
- If a rule is broken, write its name in the finding's 「決まり」 field
