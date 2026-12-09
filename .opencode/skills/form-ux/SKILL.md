---
name: form-ux
description: "Use when designing or reviewing web form UX and form design — visible labels and hints, input types, inputmode and autocomplete attributes, when to validate (submit, blur, input), writing error messages, error summaries and focus, required vs optional marking, passwords and one-time codes, multi-step forms with progress and review pages, and WCAG 2.2 form criteria."
license: MIT
---

# Form UX

Makes the agent design forms people finish: the fewest questions, correct input types and
autocomplete so browsers fill them in, validation that appears at the right moment, error
messages that say how to fix the problem, and multi-step flows that never lose data.

## When to Use This Skill
- Building sign-up, checkout, onboarding, settings or contact forms
- Reviewing a form for drop-off, mobile keyboard or autofill problems
- Deciding when to show validation errors and what they should say
- Splitting a long form into steps with progress and a review page
- Fixing form accessibility issues found by an audit

Implementation in React: `react-hook-form`; schemas and server validation: `zod-validation`;
general ARIA and contrast: `accessibility`; testing the result: `accessibility-testing`.

## Workflow
1. List every question and remove any you cannot justify; ask optional extras after the main task.
2. Order fields as people think about them (name → contact → address → payment); one column.
3. For each field pick the `type`, `autocomplete`, `inputmode` and width from the tables below.
4. Write the label, an optional hint (format or why you ask), and the error messages up front.
5. Implement validation timing (below) on top of native constraints; validate again on the server.
6. Test with autofill, a phone keyboard, keyboard-only navigation and a screen reader.

## Field Markup
```html
<form action="/signup/" method="post" novalidate>
  <div class="field">
    <label for="email">Email address</label>
    <p class="hint" id="email-hint">We'll send your receipt here.</p>
    <p class="error" id="email-error" hidden></p>
    <input id="email" name="email" type="email" autocomplete="email" spellcheck="false"
           autocapitalize="none" required aria-describedby="email-hint email-error" />
  </div>

  <fieldset>
    <legend>How should we contact you? <span class="optional">(optional)</span></legend>
    <label><input type="radio" name="contact" value="email" /> Email</label>
    <label><input type="radio" name="contact" value="phone" /> Phone</label>
  </fieldset>

  <div class="field">
    <label for="code">Verification code</label>
    <input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code"
           pattern="[0-9]{6}" maxlength="6" class="w-6ch" />
  </div>

  <button type="submit">Create account</button>
  <p>By continuing you agree to the <a href="/terms/">terms</a>.</p>
</form>
```
- Every input has a visible `<label>`; placeholders are examples at most, never the label.
- Group radios and checkboxes in `<fieldset>` + `<legend>`.
- Mark the minority: if most fields are required, label the rest "(optional)" instead of asterisks.
- Size inputs to the expected answer (postcode short, street long) so width hints at format.

## Input Types and Autocomplete
| Data | Attributes |
|---|---|
| Full name | `type="text" autocomplete="name"` (one field unless you truly need parts: `given-name`, `family-name`) |
| Email | `type="email" autocomplete="email"` |
| Phone | `type="tel" autocomplete="tel"` — accept spaces, brackets and `+` |
| Address | `street-address` or `address-line1`/`address-line2`, `address-level2` (city), `address-level1` (state/county), `postal-code`, `country` |
| Card | `cc-name`, `cc-number` (`inputmode="numeric"`), `cc-exp`, `cc-csc` |
| Sign in | `username`, `current-password`; sign up / change: `new-password` |
| One-time code | `type="text" inputmode="numeric" autocomplete="one-time-code"` |
| Birthday | `bday` (or `bday-day`, `bday-month`, `bday-year` for split fields) |
| Numbers that are identifiers (card, account, postcode) | `type="text"` + `inputmode="numeric"`, never `type="number"` |

Use `type="number"` only for real quantities. For memorable dates (birth dates) prefer three
labelled text fields (day, month, year); for near-future dates a native `type="date"` is fine.
`enterkeyhint="next"`/`"done"` labels the mobile Enter key.

## Validation Timing
"Reward early, punish late": do not show an error while someone is still typing their first
attempt; once an error is shown, clear it the moment the value becomes valid.
```js
// Works with native constraints; one message per failing validity state
const messages = {
  email: { valueMissing: 'Enter your email address', typeMismatch: 'Enter an email address in the correct format, like name@example.com' },
};
function check(input) {
  const errorEl = document.getElementById(`${input.id}-error`);
  const key = Object.keys(messages[input.name] ?? {}).find((k) => input.validity[k]);
  const msg = key ? messages[input.name][key] : '';
  errorEl.textContent = msg; errorEl.hidden = !msg;
  input.setAttribute('aria-invalid', String(Boolean(msg)));
  return !msg;
}
form.addEventListener('focusout', (e) => { if (e.target.value) check(e.target); });            // after first attempt
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') check(e.target); });
form.addEventListener('submit', (e) => {
  const invalid = [...form.elements].filter((el) => el.willValidate && !check(el));
  if (invalid.length) { e.preventDefault(); showErrorSummary(invalid); }  // summary at top, focused, links to fields
});
```
- On submit with errors: show an error summary above the form (heading + list of links to each
  field), move focus to it, and prefix the page `<title>` with "Error:".
- In React Hook Form the same timing is `mode: 'onTouched'` with the default `reValidateMode: 'onChange'`.
- CSS: style `:user-invalid` (only after interaction) rather than `:invalid` (fires on page load).

## Error Messages
- Say what went wrong and how to fix it, in plain words: "Enter a date in the past", not "Invalid date".
- Be specific to the cause: missing, wrong format, too long, out of range each get their own message.
- Keep the user's input; never clear a field because it failed validation (except passwords if policy requires).
- Put the message next to the field, above the input, and repeat it in the summary with the same text.
- Server errors (email taken, card declined) appear in the same place and style as client ones.

## Multi-Step Forms
- One topic per step; show "Step 2 of 4: Delivery" with real step names, not only a bar.
- Validate per step; Back must never lose entered data (store a draft in the server or `sessionStorage`).
- Pre-fill anything already given (WCAG 2.2 3.3.7 Redundant Entry) and end with a "Check your answers" page that links back to each step.
- Keep the URL per step so refresh and browser Back work.

## Rules
- Visible label for every control; hints and errors linked with `aria-describedby`.
- Set `autocomplete` on every personal-data field; never `autocomplete="off"` on login or address fields.
- Allow paste everywhere, including passwords and codes (WCAG 2.2 3.3.8 Accessible Authentication), and offer "Show password".
- Prefer password length and breached-password checks to composition rules (NIST SP 800-63B).
- Do not disable the submit button to signal invalid input; let submit reveal the errors. During an in-flight submit, ignore repeat clicks and show progress.
- Make tap targets at least 24×24 CSS px (WCAG 2.2 2.5.8); label buttons with the action ("Pay £40").

## Common Mistakes
- **Placeholder as label**: disappears on typing and fails contrast; use a real label plus hint.
- **Errors on first keystroke**: switch to validate-on-blur, re-validate on input after an error.
- **`type="number"` for card or phone**: spinners, scroll changes values, leading zeros lost; use text + `inputmode`.
- **Splitting names into first/last for everyone**: breaks many naming conventions; use one name field.
- **Strict phone or postcode regex**: rejects valid formats; normalise on the server instead.
- **Error summary without focus**: screen reader users never hear it; focus it on submit.

## Verify
- Autofill from a saved browser profile fills name, email, address and card fields correctly.
- On a phone, each field opens the right keyboard (email, numeric, tel).
- Submit empty, then fix one field at a time: errors appear on submit, clear as soon as each is valid.
- Keyboard only: Tab order follows visual order; the error summary links move focus to the field.
- Screen reader (VoiceOver or NVDA): each field announces label, hint, required state and error.
- Run axe on the form states (empty, errors, success); see `accessibility-testing`.
