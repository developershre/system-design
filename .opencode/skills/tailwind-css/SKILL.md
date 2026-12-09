---
name: tailwind-css
description: "Use when styling with Tailwind CSS (especially v4) — installation with Vite/PostCSS, CSS-first @theme tokens, custom utilities and variants, responsive/container queries, state variants, dark mode strategies, extracting components, class ordering and merging (prettier-plugin-tailwindcss, tailwind-merge), and v3→v4 migration."
license: MIT
---

# Tailwind CSS

## When to Use This Skill
- Starting a project with Tailwind
- Upgrading from v3 (JS config) to v4 (CSS-first)
- Defining a design system in Tailwind tokens

## Setup (v4 + Vite)
```bash
npm i tailwindcss @tailwindcss/vite
```
```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [tailwindcss()] });
```
```css
/* app.css */
@import "tailwindcss";

@theme {
  --font-sans: "Inter Variable", system-ui, sans-serif;
  --color-brand-50: oklch(0.97 0.02 260);
  --color-brand-600: oklch(0.52 0.19 260);
  --radius-card: 0.75rem;
  --breakpoint-3xl: 112rem;
}
```
Tokens in `@theme` generate utilities (`bg-brand-600`, `rounded-card`, `3xl:`) and CSS variables usable anywhere. Content detection is automatic; use `@source` for paths outside the project.

## Variants
```html
<button class="rounded-card bg-brand-600 px-4 py-2 text-white
               hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2
               disabled:opacity-50 md:px-6
               dark:bg-brand-500">
```
- Mobile-first: unprefixed = all sizes, `md:` = from md up.
- Container queries: `@container` on parent, `@md:` on children.
- `group-hover:`, `peer-checked:`, `aria-expanded:`, `data-[state=open]:` for state.

## Dark mode
Default uses `prefers-color-scheme`. For a toggle:
```css
@custom-variant dark (&:where(.dark, .dark *));
```
Better: define semantic tokens (`--color-surface`, `--color-text`) and swap them under `.dark`, so components use `bg-surface` everywhere.

## Keeping it maintainable
- Extract repeated patterns into components (React/Vue/Svelte), not `@apply` soup.
- `prettier-plugin-tailwindcss` sorts classes consistently.
- `clsx` + `tailwind-merge` (`cn()` helper) for conditional and overridable classes.
- Custom utilities: `@utility scrollbar-hidden { scrollbar-width: none; }`.
- Arbitrary values (`w-[37px]`) are an escape hatch — repeated ones belong in `@theme`.

## v3 → v4 migration
- Run `npx @tailwindcss/upgrade`.
- `tailwind.config.js` theme → `@theme` in CSS (or load the old config with `@config`).
- `@tailwind base/components/utilities` → `@import "tailwindcss"`.
- Renamed utilities (e.g., `shadow-sm` → `shadow-xs` scale shift, `outline-none` → `outline-hidden`) — review the diff visually.

## Rules
- Never build class names dynamically (`bg-${color}-500`) — the scanner can't see them; map to full class strings.
- Keep tokens semantic for colours that change by theme.
