---
name: icon-systems
description: "Use when setting up or fixing SVG icons in a web app — choosing inline SVG, icon components (SVGR, lucide-react, unplugin-icons) or an SVG sprite with symbol and use, optimising with SVGO v4, currentColor theming, 1em sizing, accessible labels for icon-only buttons, decorative aria-hidden icons, typed icon names, and replacing icon fonts."
license: MIT
---

# Icon Systems

Makes the agent build an SVG icon system that is small, themeable with `currentColor`,
consistent in size and stroke, and accessible — instead of pasted SVGs with hard-coded
colours, missing labels and an icon font nobody can debug.

## When to Use This Skill
- Choosing how a project should ship icons (component library, sprite, inline)
- Importing a designer's SVG exports and cleaning them up
- Building a typed `<Icon name="...">` component
- Making icons follow text colour, dark mode and hover states
- Fixing icon-only buttons that screen readers announce as "button" or not at all
- Migrating off an icon font (Font Awesome webfont, IcoMoon)

Logo design belongs to `brand-system`; raster image delivery to `image-optimization`; the wider accessibility review to `accessibility`.

## Choose a Delivery Method
| Method | When | Trade-off |
|--------|------|-----------|
| Icon component library (`lucide-react`, `@iconify/react`, `unplugin-icons`) | You use a stock set | Tree-shaken per named import; zero asset pipeline |
| Own icons as components (SVGR, `vite-plugin-svgr`) | React app, tens of custom icons | Each icon is JS; fine until hundreds render per page |
| External SVG sprite (`<symbol>` + `<use href>`) | Many icons, many renders, any framework or plain HTML | One cached file; must be same-origin |
| Inline `<svg>` in markup | A handful of one-off icons | Simple; duplicated bytes on every use |
| CSS `mask-image` with an SVG URL | Purely decorative icons in CSS | Colour via `background-color`; no accessible name possible |
| Icon font | Never for new work | Blurry rendering, broken when fonts are blocked, poor accessibility |

## Workflow
1. Fix the grid: one `viewBox` (e.g. `0 0 24 24`), one stroke width, rounded or square caps — agree it with design before importing.
2. Put source SVGs in `icons/` with kebab-case names (`arrow-left.svg`).
3. Optimise with SVGO (`npm i -D svgo`, v4) using a committed config.
4. Replace hard-coded colours with `currentColor` for monochrome icons.
5. Build the delivery format (sprite or components) in a script that runs in the build, and generate a TypeScript union of icon names.
6. Render through one `Icon` component that handles size and accessibility.

## SVGO v4 Config
```js
// svgo.config.mjs — run: npx svgo -f icons -o icons-optimized
export default {
  multipass: true,
  plugins: [
    'preset-default',                                    // v4 keeps viewBox and <title> by default
    'removeDimensions',                                  // drop width/height; size comes from CSS
    { name: 'convertColors', params: { currentColor: true } },   // monochrome sets only
    { name: 'removeAttrs', params: { attrs: ['data-name', 'class'] } },
  ],
};
```
- SVGO v4 removed `removeViewBox` and `removeTitle` from `preset-default`; never add `removeViewBox` back — without a viewBox icons cannot scale.
- v4 has no default export: `import { optimize } from 'svgo'`.
- Skip `currentColor` conversion for multicolour icons; expose CSS custom properties (`fill="var(--icon-accent, #f59e0b)"`) instead.

## Sprite Build and Icon Component
```js
// scripts/build-sprite.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { optimize } from 'svgo';

const files = (await readdir('icons')).filter((f) => f.endsWith('.svg')).sort();
const names = files.map((f) => f.slice(0, -4));
const symbols = await Promise.all(files.map(async (file, i) => {
  const { data } = optimize(await readFile(`icons/${file}`, 'utf8'), {
    multipass: true,
    plugins: ['preset-default', 'removeDimensions', { name: 'prefixIds', params: { prefix: names[i] } }],
  });
  const viewBox = data.match(/viewBox="([^"]+)"/)[1];
  const inner = data.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<symbol id="${names[i]}" viewBox="${viewBox}">${inner}</symbol>`;
}));
await writeFile('public/icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>`);
await writeFile('src/icon-names.ts', `export type IconName = ${names.map((n) => `'${n}'`).join(' | ')};\n`);
```
```tsx
// src/Icon.tsx
import type { IconName } from './icon-names';

type IconProps = { name: IconName; label?: string; size?: string; className?: string };

export function Icon({ name, label, size = '1em', className }: IconProps) {
  return (
    <svg
      width={size} height={size} className={className ? `icon ${className}` : 'icon'}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}
```
```css
.icon { fill: none; stroke: currentColor; stroke-width: 2; flex-shrink: 0; vertical-align: -0.125em; }
.btn:hover .icon { color: var(--accent); }          /* currentColor follows color */
/* filled icon sets instead: .icon { fill: currentColor; stroke: none; } */
```
Serve the sprite with a hashed filename or long cache plus a version query, so updates are not stuck behind old caches.

## Accessibility
```html
<!-- Decorative: text already says it -->
<button><svg aria-hidden="true"><use href="/icons.svg#trash"/></svg> Delete</button>

<!-- Icon-only control: name the button, hide the icon -->
<button aria-label="Delete invoice"><svg aria-hidden="true"><use href="/icons.svg#trash"/></svg></button>

<!-- Standalone meaningful icon (status, no text) -->
<svg role="img" aria-label="Payment failed"><use href="/icons.svg#alert"/></svg>
```
- Put the accessible name on the interactive element, not on the icon inside it.
- Icon-only buttons still need a visible tooltip or text for sighted users when the meaning is not universal.
- Meaningful icons need 3:1 contrast against their background (WCAG 1.4.11).

## Rules
- Use `currentColor` for monochrome icons; never hard-code `fill="#000"` in the source.
- Keep `viewBox`; remove `width`/`height` from source files and size with CSS or the component.
- Use `href` on `<use>`, not the deprecated `xlink:href`.
- Import library icons by name (`import { Trash } from 'lucide-react'`); never `import * as Icons`.
- Prefix or remove IDs inside icons (gradients, masks, clip paths) so two icons on one page do not collide.
- Keep one icon per meaning across the product; maintain the list in the generated `IconName` type.

## Common Mistakes
- **Sprite icons invisible**: the sprite is on another origin (CDN) — external `<use>` must be same-origin; serve it from the app origin or inline the sprite in the HTML.
- **Icon will not change colour**: paths have hard-coded `fill`/`stroke`; run `convertColors` with `currentColor` or strip those attributes.
- **Icons scale wrongly or crop**: `viewBox` was removed or each icon uses a different grid.
- **Gradient icon breaks when two are on screen**: duplicate IDs; use `prefixIds`.
- **Screen reader reads "image" or file names**: missing `aria-hidden` on decorative icons, or SVG `<title>` left from the design tool.
- **Bundle grew by megabytes**: whole icon pack imported or an icon font with every glyph shipped.

## Verify
- `npx svgo -f icons -o icons-optimized --config svgo.config.mjs` runs cleanly; compare total size before and after (`du -sh icons icons-optimized`).
- `grep -L 'viewBox' icons-optimized/*.svg` prints nothing; `grep -l 'fill="#' icons-optimized/*.svg` lists only intentional multicolour icons.
- `tsc --noEmit` fails on `<Icon name="does-not-exist" />`.
- Accessibility tree in DevTools: icon-only buttons show the intended name; decorative icons are absent.
- Toggle dark mode and hover states: every icon follows the text colour.
