---
name: email-templates
description: "Use when building or fixing HTML email templates — table-based layouts, inline CSS, classic Outlook (Word engine) quirks and MSO conditional comments, bulletproof buttons, responsive and hybrid layouts, dark mode with color-scheme and prefers-color-scheme, React Email 6 or MJML 5, preheaders, plain-text parts, Gmail clipping, accessibility, and testing with Litmus, Email on Acid or Mailpit."
license: MIT
---

# HTML Email Templates

Make the agent produce HTML email that renders in Gmail, Apple Mail and both Outlooks:
table-based structure, inlined styles, deliberate dark mode, real text instead of images, and
a test pass in real clients before anything is sent. For sending APIs see `resend-email` and
`sendgrid-email`; for the words themselves see `email-writing` and `newsletter-writing`.

## When to Use This Skill
- Building transactional templates (receipts, password resets, invites) or a newsletter layout
- An email looks fine in the browser but breaks in classic Outlook or Gmail
- Logos or text disappear or invert badly in dark mode
- Choosing between hand-coded HTML, React Email and MJML
- Gmail shows "[Message clipped]" or styles vanish after sending

## Workflow
1. Pick the tool: React Email if templates live in a TypeScript codebase, MJML for
   designer-owned or language-agnostic templates, hand-written HTML only for one-off fixes.
2. Lay out with nested `role="presentation"` tables, a 600–640 px content column, and a
   fluid fallback (`width="100%"` plus `max-width`), wrapped in MSO ghost tables for Outlook.
3. Keep CSS inline for everything that must render; put only media queries, dark-mode rules
   and resets in a `<head>` `<style>` block. Let the tool inline at build time.
4. Use system or web-safe font stacks with a fallback (`Arial, Helvetica, sans-serif`); web
   fonts work only in some clients.
5. Add a hidden preheader, `alt` text on every image, `lang` on `<html>`, and a plain-text part.
6. Design dark mode on purpose (section below) and test it.
7. Keep the HTML under ~100 KB so Gmail does not clip it (it clips around 102 KB).
8. Test in real clients (Litmus or Email on Acid) and locally with Mailpit before sending.

## Base Skeleton
```html
<!doctype html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>Your receipt</title>
  <!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
  <style>
    :root { color-scheme: light dark; supported-color-schemes: light dark; }
    @media (max-width: 600px) { .px { padding-left: 16px !important; padding-right: 16px !important; } }
    @media (prefers-color-scheme: dark) { .card { background-color: #18181b !important; } .ink { color: #f4f4f5 !important; } }
    [data-ogsc] .ink { color: #f4f4f5 !important; } /* Outlook apps that rewrite colours */
  </style>
</head>
<body style="margin:0; padding:0; background-color:#f4f4f5;">
  <div style="display:none; max-height:0; overflow:hidden;">Order #1042 is confirmed. Here is your receipt.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;">
    <tr><td align="center" style="padding:24px 0;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px; background-color:#ffffff;">
        <tr><td class="px ink" style="padding:32px 40px; font-family:Arial, Helvetica, sans-serif; font-size:16px; line-height:24px; color:#18181b;">
          <h1 style="margin:0 0 16px; font-size:24px; line-height:32px;">Thanks for your order</h1>
          <p style="margin:0 0 24px;">Your receipt is attached and your order ships within two days.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="border-radius:6px; background-color:#2563eb;">
              <a href="https://example.com/orders/1042/" style="display:inline-block; padding:12px 24px; font-family:Arial, Helvetica, sans-serif; font-size:16px; font-weight:bold; color:#ffffff; text-decoration:none; border-radius:6px;">View your order</a>
            </td>
          </tr></table>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>
```

## Client Realities
| Client | Engine / behaviour | What to do |
|--------|--------------------|------------|
| Classic Outlook for Windows | Microsoft Word rendering; ignores `max-width`, flex, grid, background images on most elements, padding on inline `<a>` | Ghost tables in `<!--[if mso]>`, widths as HTML attributes, padding on `<td>`, VML only where essential |
| New Outlook for Windows, Outlook.com | Web engine; may rewrite colours in dark mode and add `data-ogsc`/`data-ogsb` attributes | Target those attributes for dark-mode fixes |
| Gmail (web and apps) | Supports a `<style>` block and media queries; strips unsupported CSS; clips at ~102 KB; apps apply their own dark-mode inversion | Inline critical styles, keep markup small, test logos on dark backgrounds |
| Apple Mail (macOS, iOS) | Best CSS support; honours `prefers-color-scheme` | Use it as the progressive-enhancement target, not the baseline |

Classic Outlook stays in use for years (Microsoft supports it until at least 2029), so keep
testing both Outlooks.

## Dark Mode
- Declare `color-scheme` (meta and `:root`) so clients that respect it do not force-invert.
- Provide dark overrides with `@media (prefers-color-scheme: dark)` and `!important`; Apple Mail
  and several Outlook apps honour it, Gmail's apps do not and invert colours themselves.
- Use transparent PNG logos with a light outline or a dark-mode variant swapped by class;
  avoid pure black on pure white and text baked into images.
- Never rely on background colour alone to convey meaning; inverted clients may flip it.

## React Email 6 and MJML 5
```tsx
// emails/receipt.tsx — React Email 6: everything imports from "react-email"
import { Html, Head, Preview, Body, Container, Heading, Text, Button, Tailwind, render, toPlainText } from "react-email";

export default function Receipt({ orderId, url }: { orderId: string; url: string }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{`Order #${orderId} is confirmed`}</Preview>
      <Tailwind>
        <Body className="bg-zinc-100 font-sans">
          <Container className="mx-auto max-w-[600px] bg-white p-8">
            <Heading className="text-2xl">Thanks for your order</Heading>
            <Text>Your order #{orderId} ships within two days.</Text>
            <Button href={url} className="rounded-md bg-blue-600 px-6 py-3 font-bold text-white">View your order</Button>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

export async function build(props: { orderId: string; url: string }) {
  const html = await render(<Receipt {...props} />);
  return { html, text: toPlainText(html) };
}
```
- Preview with `npx email dev` (the `email` CLI from `react-email`, which also needs `@react-email/ui`).
  Migrating from v5: replace `@react-email/components` imports with `react-email`.
- MJML 5: `npx mjml src/receipt.mjml -o dist/receipt.html`; author with `mj-section`/`mj-column`/
  `mj-button` and let MJML emit the tables and MSO conditionals. MJML 5 minifies output more
  aggressively than v4, so diff the HTML when upgrading.

## Rules
- Use tables for layout and `role="presentation"` on every layout table.
- Inline all critical CSS; never depend on classes alone for colour, size or spacing.
- Write real HTML text; never ship an image-only email. Give every image `alt`, `width` and `height` attributes.
- Always send a plain-text alternative and a preheader.
- Use absolute HTTPS URLs for images and links; no JavaScript, forms or embedded video.
- Keep font size at least 14 px for body copy and tap targets at least 44 px tall.

## Common Mistakes
- **Layout collapses to full width in Outlook.** `max-width` without an MSO ghost table or `width` attribute.
- **Button shrinks to its text in Outlook.** Padding on the `<a>` only; put background and padding on the `<td>`.
- **Gaps under images.** Add `display:block` to images in table cells.
- **Logo vanishes in dark mode.** Dark logo on transparent background; add a light stroke or a swapped variant.
- **"[Message clipped]" in Gmail.** Bloated inlined CSS or tracking markup pushed the HTML past ~102 KB.
- **Styles gone after sending.** The ESP or a `<style>` block was stripped; inline with the build tool, not by hand.

## Verify
```bash
docker run -d -p 8025:8025 -p 1025:1025 axllent/mailpit   # local SMTP on :1025, inbox UI on :8025
du -k dist/*.html                                          # each template well under 100 KB
```
- Send each template to Mailpit and check its HTML and link checks; then run a Litmus or Email
  on Acid preview across classic Outlook, new Outlook, Gmail (web, iOS, Android) and Apple Mail, light and dark.
- Read the plain-text part on its own; links and key facts must survive.
- Check contrast (WCAG 4.5:1 for body text) in both themes and zoom to 200%.
