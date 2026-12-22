# Viewpoints 2.1 to 2.7: design

## 2.1 YAGNI: was an unrequested feature added?

- Are there unused variants, sizes, or props? Search `playground/`, stories, and other components with `grep`, and report anything used nowhere
- Do prop values add values absent from the props table in `docs/components/props.md`? If so, did the table and stories change with them?
- Was a polymorphism mechanism such as an `as` prop added before it was needed?

## 2.2 DRY and tokens: is the same look written in several places?

- Are class sequences such as the focus ring (`focus-visible:ring-2 focus-visible:ring-ring`), the disabled look, or the input border copied across 3 or more components? For 3 or more, propose sharing them. For 2, wait and see
- Is color written other than with token classes (`bg-primary`, `text-danger-text`, and other names in `tokens/tokens.json`)? Report `#3B82F6`, `text-blue-500`, `bg-[...]`
- Is spacing within the 5 steps (`docs/spacing/scale.md`: the numbers 1, 2, 4, 6, 8)? Report `px-3`, `py-3`, `gap-5`. Only arbitrary values for safe areas are allowed
- Do corner radii follow the per-component table in `docs/spacing/radius.md` (buttons and inputs `rounded-md`, cards `rounded-lg`, badges `rounded-sm`)?
- Is stacking order one of the values in the table in `docs/layout/surface.md` (`z-10`, `z-50`)? Do things shown in the top layer (dialog, drawer, menu, popover, tooltip, toast) carry no `z-` class (`LAYOUT-032`)?

## 2.3 Separation of concerns: does each component do one job?

- Does a component also handle data fetching, submission, input validation, or routing?
- Is state locked inside the component so the caller cannot control it? Is the next state decided by the caller, as with the sort direction (`direction` and `onSort` of `SortableHeader`)?
- Can content be passed through `children` or props? Is it passed the same way as in the usage examples in `docs/components/<部品>.md`?

## 2.4 Coupling: are components tied too tightly to each other or to external libraries?

- Does a component `import` a router, state management, or data fetching library? The only external libraries a component may use are `lucide-react` among the `dependencies` in `package.json`, and the `peerDependencies` (React). `@fontsource-variable/noto-sans-jp` is for `tokens.css` to load the font; components do not `import` it
- Does a component touch `document.body` or global values directly?
- Does a component rely on another component's internals (class names, DOM structure)?
- Conversely, is combining components always used together (`Label`, `Input`, `FieldError`, and `Field`, which bundles them) left entirely to the caller?

## 2.5 Extension and `className`: is the look overridden?

- Is `className` used for anything other than outer placement (margin and width) (the props table in `docs/components/props.md`)? Report a component that passes color, size, radius, or font weight to another component's `className`. However, `Skeleton` size (height and width) and table cell alignment and wrapping (`text-center`, `whitespace-nowrap`, and so on) are exceptions and may be passed via `className`, because they vary by place of use and props would multiply too much
- `lib/cn.ts` does not resolve class conflicts. When two classes of the same property (two text colors, two heights) are on one element, which applies is decided by CSS output order, not by writing order. Mark this as 「直す」 (example: #24)
- Add a new kind of look as a variant of the component, not by wrapping and overriding it (as `muted` was added to `Button` for table sort headers). Also write the added variant in the props table in `docs/components/props.md`

## 2.6 How Tailwind classes are written

- Are class names built by string concatenation or template strings (`` `bg-${color}` ``)? Tailwind cannot read the class and no CSS is emitted. Write per-variant classes literally in a `Record` (the form in `components/button/Button.tsx`)
- `tokens.css` reads the build output through `@source`, so is the code written such that class names survive as-is in the `.js` emitted to `dist/`?

## 2.7 Naming: do names show the content and usage?

- Do component, prop, and variant names follow the same convention as existing components? The repository's existing style is the standard; do not demand renames based on general advice (such as 「`isOpen` より `isModalOpen`」, prefer the latter)
- Does the `variant` of banners and badges use `StatusVariant` from `lib/variant.ts`? Is a type with the same meaning rewritten per component?
- Is a state that has not reached its goal (such as a draft) painted the same color as one that has? Use `inactive` (`COMPONENTS-007` in `docs/components/badge.md`)
