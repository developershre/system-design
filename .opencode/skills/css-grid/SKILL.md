---
name: css-grid
description: "Use when laying out pages and components with CSS Grid and Flexbox — choosing grid vs flex, grid-template-areas, auto-fit/auto-fill with minmax, fr units and minmax(0, 1fr), subgrid for aligned cards, implicit grids and dense packing, flex wrapping and overflow fixes, container queries for component layouts, source order accessibility, and DevTools grid debugging."
license: MIT
---

# CSS Grid and Flexbox

Makes the agent pick the right layout primitive and write CSS Grid and Flexbox that holds up
with real content: no magic widths, no overflow surprises, no media-query pile-ups, and
visual order that still matches reading order.

## When to Use This Skill
- Building a page shell (header, sidebar, main, footer) or a dashboard layout
- Making a responsive card grid that needs no breakpoints
- Aligning card titles, bodies and buttons across a row (subgrid)
- Fixing content that overflows, columns that blow out, or items that refuse to shrink
- Deciding between Grid and Flexbox for a component
- Converting float or absolute-position layouts to modern CSS

Breakpoint strategy, fluid type and touch targets belong to `responsive-design`; utility-class syntax to `tailwind-css`.

## Grid or Flex
| Layout | Use | Why |
|--------|-----|-----|
| Rows **and** columns must line up | Grid | Two-dimensional tracks |
| Page shell, dashboard, form label/field columns | Grid with `grid-template-areas` or named columns | Layout is defined on the parent |
| A row of items sized by their content (nav, toolbar, tags, button group) | Flex | One dimension, content-out sizing |
| Push one item to the end | Flex + `margin-inline-start: auto` | Simplest |
| Equal-width cards that wrap | Grid `repeat(auto-fit, minmax(...))` | Flex-wrap leaves orphan widths on the last row |
| Centre one thing | Grid `place-items: center` | One declaration |

## Workflow
1. Write the HTML in reading order first; never reorder the DOM for layout.
2. Choose Grid or Flex per container using the table above; nesting both is normal.
3. Define tracks with intrinsic, flexible sizes (`minmax`, `fr`, `auto`, `fit-content`) before reaching for media queries.
4. Use `gap` for spacing between items; keep margins for spacing outside the container.
5. Add a container query only when a component's layout depends on its own width.
6. Test with long words, empty states, 200% zoom and a 320px-wide viewport.

## Core Patterns
```css
/* Page shell with named areas; collapses to one column on narrow screens */
.app {
  display: grid;
  min-height: 100dvh;
  grid-template:
    "header header" auto
    "nav    main"   1fr
    "footer footer" auto / minmax(12rem, 16rem) minmax(0, 1fr);
}
.app > header { grid-area: header; }
.app > nav    { grid-area: nav; }
.app > main   { grid-area: main; }
.app > footer { grid-area: footer; }
@media (width < 48rem) {
  .app { grid-template: "header" auto "main" 1fr "nav" auto "footer" auto / minmax(0, 1fr); }
}

/* Responsive card grid with no breakpoints */
.cards {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
}

/* Cards whose header, body and actions align across the row (subgrid) */
.card {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;
  gap: 0.75rem;
}

/* Content column with full-bleed breakouts */
.prose {
  display: grid;
  grid-template-columns: [full-start] minmax(1rem, 1fr) [content-start] min(65ch, 100% - 2rem) [content-end] minmax(1rem, 1fr) [full-end];
}
.prose > * { grid-column: content; }
.prose > .bleed { grid-column: full; }
```
- `auto-fit` collapses empty tracks so items stretch; `auto-fill` keeps empty tracks so items keep their size.
- `min(18rem, 100%)` stops the minimum from overflowing containers narrower than 18rem.
- A bare `1fr` means `minmax(auto, 1fr)`: long URLs or code blocks force the track wider. Use `minmax(0, 1fr)` for tracks holding unbreakable content.

## Flexbox Patterns
```css
.toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
.toolbar .spacer { margin-inline-start: auto; }        /* push the rest to the end */

.media { display: flex; gap: 1rem; }
.media > img  { flex: none; inline-size: 4rem; }
.media > .body { flex: 1; min-inline-size: 0; }        /* allow text to shrink and truncate */

.equal > * { flex: 1 1 0; }                            /* equal widths regardless of content */
```
Flex items default to `min-width: auto`, so they will not shrink below their content. Add `min-inline-size: 0` (or `overflow: hidden`) on the item that should truncate.

## Component Layout with Container Queries
```css
.product { container-type: inline-size; container-name: product; }
.product-inner { display: grid; gap: 1rem; }
@container product (inline-size > 30rem) {
  .product-inner { grid-template-columns: 10rem minmax(0, 1fr); }
}
```
The container cannot size itself from its children in the queried axis, so give it a width from its parent (a grid track, a flex basis). Use `cqi` units for type or spacing that should scale with the container.

## Implicit Grid, Packing and Masonry
- Items placed beyond explicit tracks create implicit ones; size them with `grid-auto-rows: minmax(8rem, auto)`.
- `grid-auto-flow: dense` back-fills gaps for galleries, but changes visual order; never use it for content read in sequence.
- Native masonry (`display: grid-lanes`) is not supported in every major browser yet. Use it only inside `@supports (display: grid-lanes)` with a normal grid fallback.

## Rules
- Keep visual order equal to DOM order; `order`, `grid-area` placement and `dense` must not change meaning or tab sequence.
- Prefer `gap` over margins on children.
- Prefer intrinsic sizing (`minmax`, `auto-fit`, `fit-content`) over fixed pixel widths and breakpoint ladders.
- Use logical properties (`inline-size`, `margin-inline`, `padding-block`) so RTL layouts work.
- Use `100dvh`, not `100vh`, for full-height shells on mobile.
- Do not position layout with `position: absolute`; reserve it for overlays and decoration.

## Common Mistakes
- **Horizontal scroll from one long word or `<pre>`**: tracks are `1fr` (min `auto`); switch to `minmax(0, 1fr)` and let the `pre` scroll inside itself.
- **Flex text will not truncate**: missing `min-inline-size: 0` on the flex child that has `text-overflow: ellipsis`.
- **Subgrid has no effect**: the card must span the parent rows it shares (`grid-row: span 3`) and be `display: grid` with `grid-template-rows: subgrid`; the child count must match the spanned rows.
- **auto-fit grid shows one huge item**: with few items `auto-fit` stretches them; use `auto-fill` or cap with `minmax(18rem, 24rem)`.
- **`grid-template-areas` ignored**: area strings are not rectangular, or a row has a different number of cells.
- **Container query never matches**: no `container-type` on an ancestor, or the query targets the container element itself instead of its descendants.

## Verify
- DevTools → Elements: toggle the grid/flex badges to overlay tracks, line names and areas; check no track is wider than expected.
- Resize from 320px to 1920px (and 200% zoom): no horizontal scrollbar, no overlapping content.
- Paste a 60-character unbroken string and an empty state into each layout area.
- Tab through the page: focus order follows the visual order.
- Run `document.querySelectorAll('*').forEach(e => e.scrollWidth > e.clientWidth && console.log(e))` in the console to list overflowing elements.
