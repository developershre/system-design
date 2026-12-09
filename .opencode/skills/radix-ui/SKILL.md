---
name: radix-ui
description: "Use when building accessible React components on Radix UI Primitives — the unified radix-ui package, Dialog, DropdownMenu, Popover, Select, Tabs, Tooltip, Accordion, asChild composition, controlled open state, Portal, data-state and data-side styling, CSS variables, enter/exit animation with forceMount, VisuallyHidden titles, and keyboard/focus behaviour."
license: MIT
---

# Radix UI

Makes the agent build design-system components on Radix UI Primitives correctly: the right
parts in the right order, composition through `asChild`, styling through data attributes,
and accessibility that comes free only if you do not fight it.

## When to Use This Skill
- Building a dialog, menu, popover, select, tabs, tooltip or accordion without a styled kit
- Wrapping Radix parts into your own design-system components
- Styling open/closed states and placement with Tailwind or CSS
- Animating enter and exit, including with Motion or React Spring
- Fixing focus traps, scroll lock, "DialogContent requires a DialogTitle" warnings or a broken `asChild`

Want pre-styled, copy-in components built on Radix? Use `shadcn-ui`. Broader accessibility auditing: `accessibility`. Motion design: `ui-animation`.

## Workflow
1. Install the single package: `npm i radix-ui` (it bundles every primitive). Older code imports per-primitive packages like `@radix-ui/react-dialog`; both work, do not mix versions of the same primitive.
2. Import as a namespace: `import { Dialog } from "radix-ui"` (or `import * as Dialog from "radix-ui/dialog"` if your bundler tree-shakes poorly).
3. Copy the anatomy from the primitive's docs page and keep every part (Root, Trigger, Portal, Content, Title...). Parts are what make it accessible.
4. Wrap the parts in your own components with your styles; expose a small API (`<ConfirmDialog title onConfirm>`), not every Radix prop.
5. Style states with `[data-state]`, `[data-side]`, `[data-disabled]`, `[data-highlighted]`.
6. Test with keyboard only and a screen reader before shipping.

## Dialog, Composed
```tsx
import * as React from "react";
import { Dialog, VisuallyHidden } from "radix-ui";

type Props = { open: boolean; onOpenChange: (o: boolean) => void; isSaving: boolean };

export function EditProfile({ open, onOpenChange, isSaving }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <Button variant="outline">Edit profile</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 w-[min(90vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-6"
          onInteractOutside={(e) => { if (isSaving) e.preventDefault(); }}   // keep open while saving
        >
          <Dialog.Title className="text-lg font-semibold">Edit profile</Dialog.Title>
          <Dialog.Description>Changes are visible to your team.</Dialog.Description>
          <ProfileForm onSaved={() => onOpenChange(false)} />
          <Dialog.Close asChild>
            <button aria-label="Close">×</button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// No visible title in the design? Keep it for screen readers:
// <VisuallyHidden.Root asChild><Dialog.Title>Search</Dialog.Title></VisuallyHidden.Root>
// No description at all? Remove the part and pass aria-describedby={undefined} to Dialog.Content.
```
`Dialog.Root` is modal by default: focus is trapped, the page behind is inert and scroll is locked; Esc closes and focus returns to the trigger.

## asChild Composition
`asChild` makes Radix merge its props, handlers and ref into your single child instead of rendering its own element. The child component must:
```tsx
// React 19: ref is a regular prop. React 18: wrap with React.forwardRef.
function Button({ ref, ...props }: React.ComponentProps<"button">) {
  return <button ref={ref} {...props} />;                // spread ALL props, attach ref
}
```
- Pass exactly one child element; no fragments, strings or arrays.
- Keep the child semantically compatible: a Trigger needs something focusable and clickable (`button`, `a`).
- Composing several primitives on one element nests triggers: `<Tooltip.Trigger asChild><Dialog.Trigger asChild><Button/></Dialog.Trigger></Tooltip.Trigger>`.

## Choosing and Configuring Primitives
| Need | Primitive | Key settings |
|------|-----------|--------------|
| Blocking task or confirmation | `Dialog` / `AlertDialog` | AlertDialog for destructive confirms (no outside-click close) |
| Actions list from a button | `DropdownMenu` | `Item onSelect`, `CheckboxItem`, `Sub` for nested menus |
| Rich non-modal content anchored to a trigger | `Popover` | `align`, `sideOffset`, `collisionPadding` |
| Short hint on hover/focus | `Tooltip` | Wrap the app in `Tooltip.Provider` (`delayDuration`); never put interactive content inside |
| Choose one value from a list | `Select` | `position="popper"` to anchor below the trigger |
| Disclosure sections | `Accordion` | `type="single" collapsible` or `type="multiple"` |
| Views in one page | `Tabs` | `activationMode="manual"` when panels are expensive |

## Styling and Animation
```css
/* Placement-aware animation and sizing from Radix CSS variables */
.PopoverContent[data-state="open"][data-side="bottom"] { animation: slideDown 160ms ease-out; }
.PopoverContent { max-height: var(--radix-popover-content-available-height); }
.SelectContent  { min-width: var(--radix-select-trigger-width); }
.AccordionContent[data-state="open"]   { animation: open 200ms ease-out; }
.AccordionContent[data-state="closed"] { animation: close 200ms ease-in; }
@keyframes open  { from { height: 0 } to { height: var(--radix-accordion-content-height) } }
@keyframes close { from { height: var(--radix-accordion-content-height) } to { height: 0 } }
@media (prefers-reduced-motion: reduce) { * { animation-duration: 1ms !important; } }
```
- CSS keyframe exit animations just work: Radix delays unmount until the animation on `[data-state="closed"]` ends.
- JS animation libraries that control unmounting need `forceMount` on `Portal`/`Overlay`/`Content` and you rendering conditionally with `open` state.

## Rules
- Always render `Title` in Dialog and AlertDialog; hide it with `VisuallyHidden` if the design has none.
- Use `Portal` for overlays so `overflow: hidden` and `z-index` on ancestors cannot clip them.
- Control state (`open` + `onOpenChange`) only when something outside the component must open or close it; otherwise use uncontrolled defaults.
- Veto default behaviour with `event.preventDefault()` inside `onEscapeKeyDown`, `onInteractOutside` or `onSelect`; never `stopPropagation` in handlers on parts.
- Never add `role`, `aria-expanded` or `tabIndex` that Radix already manages.
- Upgrade all primitives together (one `radix-ui` version) to avoid duplicate context instances.

## Common Mistakes
- **`asChild` does nothing or clicks break**: the child does not spread props or forward its ref.
- **Menu item opening a dialog closes both**: open the dialog from `onSelect` after the menu closes (control the dialog's `open` state outside the menu), or render the dialog outside the menu tree.
- **Popover clipped or behind a header**: missing `Portal`, or a parent stacking context; raise `z-index` on the content.
- **Exit animation never plays**: the parent unmounts the whole Root; keep Root mounted and toggle `open`.
- **Tooltip on a disabled button never shows**: disabled elements fire no pointer events; wrap the button in a `span` trigger.
- **Select with an empty-string item value**: Radix reserves `""` for clearing; use a real value like `"none"`.

## Verify
- Keyboard only: Tab to the trigger, Enter/Space opens, arrows move through menu items, Esc closes, focus returns to the trigger.
- Screen reader (VoiceOver or NVDA): the dialog announces its title and description; menus announce item counts.
- Console shows no Radix accessibility warnings (missing Title/Description).
- Tests with Testing Library: `await user.click(getByRole("button", { name: "Edit profile" }))`, then `getByRole("dialog", { name: "Edit profile" })` exists; after Esc it is gone.
- `npx @axe-core/cli <url>` or the axe DevTools extension reports no violations with each overlay open.
