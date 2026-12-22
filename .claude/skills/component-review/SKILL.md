---
name: component-review
description: Plain UIの部品（components/）、共通の関数（lib/）、見本のページ（playground/）の差分やコードを、設計の観点と docs/ の決まりでレビューするときに使う。「部品をレビューして」「このコンポーネントの設計を見て」「決まりを守れているか見て」と頼まれたとき、部品を足す・直すPRを出す前に使う。
---

# Component review

Check that developers who use a component can use it as the rules intend, without hesitation and without breakage. Report only real problems you can point to by file and line. Do not report differences of taste.

Write the review in Japanese.

Do not fix code or documentation during the review (a rule in `AGENTS.md`). Fix only after a human asks.

## 1. Gather the premises

Before reviewing, read the following.

- The target diff: if none is specified, `git diff` and `git diff --staged`. If there is no diff, the whole directory of the specified component
- Rules for the components the diff touches: choose from the document list in `docs/design.md`. For any component, read `docs/components/props.md` (common props) and `docs/components/prohibitions.md` (prohibitions spanning components), reached from the index `docs/components.md`, plus `docs/components/<部品>.md` (`<部品>` is the component) for each component the diff touches. For inputs and errors, also read the `docs/form/` files reached from the index `docs/form.md`; for lists and paging, `docs/list/` reached from the index `docs/list.md`
- `docs/rules.md`: how to read the rule names attached to prohibitions (`COLOR-003`) and the check types
- `package.json`: `exports`, `files`, `dependencies`, `peerDependencies`
- `components/index.ts`, `lib/variant.ts`, `lib/cn.ts`

When documentation and existing code disagree, the code is right (`AGENTS.md`). Keep disagreements apart from findings and list them at the end under 「ドキュメントとの食い違い」 (mismatches with documentation).

## 2. Check each viewpoint

There are 14 viewpoints. Skip those that do not apply to the diff. When one conflicts with the rule it refers to, the rule wins.

Read both files before checking, and keep the numbers when naming a viewpoint in a finding.

- `references/design.md`: 2.1 YAGNI, 2.2 DRY and tokens, 2.3 separation of concerns, 2.4 coupling, 2.5 extension and `className`, 2.6 how Tailwind classes are written, 2.7 naming
- `references/behavior.md`: 2.8 conventions, 2.9 dependencies and bundle, 2.10 backward compatibility, 2.11 input handling, 2.12 side effects, 2.13 accessibility and interaction, 2.14 documented prohibitions

## 3. Check the log and tests

- For a diff that changes a component or rule, is one row added at the end of the table in `LOG.md`? Does it follow `docs/log.md` (is the reason for the change from the user's viewpoint; is the date and time when the change was actually finished, not later than when the entry was written)?
- For a diff that changes behavior, were tests added? Do they get elements by role (`getByRole`) and check keyboard operation and `aria-*` toggling?
- For a diff that changes the look, was a story added? If a sample page screen changed, does the PR include `pnpm screenshot` images?

## 4. Run the checks

Run these commands from `AGENTS.md` at the repository root and write the results in the reply. Say so for any check you could not run.

```bash
pnpm check:tokens
pnpm check:types
pnpm test
pnpm check:package
```

Use `pnpm storybook`, `pnpm dev:document-manager`, and `pnpm screenshot` only when the look needs checking.

## 5. Verify the findings

Before writing findings, check each one against the following and drop any that fail.

- You can point to the file and line
- You can describe the problem with a concrete usage or input ("may cause trouble later", 「将来困るかも」, alone is not a finding)
- It does not contradict the `docs/` rules. If you think a rule itself has a problem, write it apart from findings under 「決まりへの提案」 (proposals on rules)

## 6. Response format

Order by severity, heaviest first. Use these 3 levels.

| Severity | Criterion |
| --- | --- |
| 直す (fix) | Wrong look or behavior, breakage for consumers, violation of a `docs/` rule |
| 直したほうがよい (should fix) | Works now but breaks easily on the next change, or consumers will hesitate |
| 好みに近い (near taste) | Fine without fixing. Limit to 3 |

Write each finding in this form.

```md
### <重さ>：<一行の要約>

- 場所：`<ファイル>:<行>`
- 観点：<2.1〜2.14 か 3 のどれか>
- 決まり：<決まりの名前（`COLOR-003`）と、参照した docs/ のファイルと見出し。禁止事項のほかの節なら、ファイルと見出しだけ。一般論だけなら「なし」>
- 問題：<どの使い方か入力で、何が起きるか>
- 直し方：<案。複数あれば比べて、おすすめを1つ選ぶ>
```

After the findings, write:

- The check commands run with their results, and the checks that could not be run
- ドキュメントとの食い違い (omit if none)
- 決まりへの提案 (omit if none)

If there are 0 findings, say there are 0.

## Prohibitions

### Do not write just to fill the list of viewpoints

Do not write 「問題なし」 (no problem) for each viewpoint without one. It inflates the output and readers miss the real problems.

### Do not make existing style change on general advice alone

Do not base a finding on general advice that differs from the repository's existing style or the `docs/` rules. If you think a rule should change, write it under 「決まりへの提案」 and let a human decide.

### Do not fix during the review

Even when you find a problem, do not fix code or documentation. Do no git operations either (`AGENTS.md`).
