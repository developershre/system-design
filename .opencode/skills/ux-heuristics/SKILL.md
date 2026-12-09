---
name: ux-heuristics
description: "Use when running a heuristic evaluation or UX review of a running web app — applying Nielsen's 10 usability heuristics to real task flows, capturing evidence with Playwright screenshots, rating each issue on the 0–4 severity scale (frequency, impact, persistence), and writing a prioritised findings report with fixes."
license: MIT
---

# UX Heuristic Review

Makes the agent perform a disciplined heuristic evaluation: it drives the real UI through the
tasks that matter, checks each screen against Nielsen's 10 heuristics, records evidence, rates
severity consistently, and hands back a report a team can act on — not a list of opinions.

## When to Use This Skill
- "Review the UX of this app/page/flow" or "why is this confusing?"
- Before a launch, to catch usability problems cheaply before user testing
- Comparing a redesign with the current version on the same tasks
- Turning vague feedback ("it feels clunky") into specific, rated issues
- Producing a findings report for designers and engineers

This is an expert review, not research with users — for interviews and usability tests use
`ux-research`. WCAG conformance checks belong in `accessibility-testing`; form-specific rules in `form-ux`.

## Workflow
1. **Scope**: write down the product, the target users, 3–5 key tasks ("create a project and invite a
   teammate"), and the devices (desktop, phone). Get these from the user or the README; do not guess silently.
2. **Run it**: start the app locally (`npm run dev`) or use the staging URL, with realistic seed data and
   a fresh account so empty states and onboarding are visible.
3. **Pass 1 – learn**: walk every task end to end without judging; note the flow and screens.
4. **Pass 2 – evaluate**: repeat each task; at every screen and state (empty, loading, error, success)
   check the heuristics below. Capture a screenshot for each finding.
5. **Rate** each finding 0–4 using frequency, impact and persistence; write a concrete fix.
6. **Merge** duplicates, group by task, order by severity, and list what works well.
7. **Report** in the format below, stating clearly that this is a single-evaluator review.

## Evidence Capture
```ts
// scripts/ux-capture.ts — run: npx tsx scripts/ux-capture.ts (needs `npm i -D playwright tsx`)
import { chromium, type Page } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const viewports = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

const tasks: Record<string, (page: Page, shot: (name: string) => Promise<void>) => Promise<void>> = {
  'create-project': async (page, shot) => {
    await page.goto(`${BASE}/projects/`); await shot('01-list-empty');
    await page.getByRole('button', { name: /new project/i }).click(); await shot('02-dialog');
    await page.getByRole('button', { name: /create/i }).click(); await shot('03-submit-empty');
    await page.getByLabel(/name/i).fill('Q3 launch');
    await page.getByRole('button', { name: /create/i }).click(); await shot('04-after-create');
  },
};

const browser = await chromium.launch();
for (const [vpName, viewport] of Object.entries(viewports)) {
  const page = await browser.newPage({ viewport, isMobile: vpName === 'mobile', hasTouch: vpName === 'mobile' });
  page.on('console', (m) => m.type() === 'error' && console.log(`[${vpName}] console error: ${m.text()}`));
  for (const [task, run] of Object.entries(tasks)) {
    const shot = (name: string) => page.screenshot({ path: `ux-review/${vpName}/${task}/${name}.png`, fullPage: true }).then(() => {});
    await run(page, shot).catch((e) => console.log(`[${vpName}] ${task} blocked: ${e.message}`)); // a blocked task is a finding
  }
  await page.close();
}
await browser.close();
```
Also test slow and failing conditions: throttle the network in DevTools, or use `page.route()` to
delay or fail an API call, and see whether the UI explains what is happening.

## The 10 Heuristics: What to Check
1. **Visibility of system status** — loading indicators for waits over about a second, save/sent confirmation, current nav item, progress in multi-step flows, upload progress.
2. **Match between the system and the real world** — user vocabulary instead of internal or database terms, local date/number/currency formats, logical order of information.
3. **User control and freedom** — Cancel and Back work, Escape closes dialogs, undo instead of "Are you sure?" where possible, no dead ends, easy to leave onboarding.
4. **Consistency and standards** — the same action has the same name, icon and position everywhere; links look like links; platform conventions (logo → home, checkbox vs toggle semantics).
5. **Error prevention** — constraints and sensible defaults, disabled impossible options with a reason, confirmation for destructive or irreversible actions, inline format hints.
6. **Recognition rather than recall** — options visible, icon buttons labelled, recent items and search suggestions, information carried across steps instead of remembered.
7. **Flexibility and efficiency of use** — keyboard shortcuts, bulk actions, saved filters, deep links that survive reload, sensible defaults for experts without hurting novices.
8. **Aesthetic and minimalist design** — one primary action per view, no competing banners, content hierarchy clear at a glance, nothing rarely needed in the main path.
9. **Help users recognise, diagnose and recover from errors** — plain-language messages that say what happened and how to fix it, input preserved, retry offered, no raw codes or stack traces.
10. **Help and documentation** — contextual help where people get stuck, empty states that explain the next step, searchable docs for complex features.

## Severity Rating
| Score | Meaning (Nielsen) | Typical example |
|---|---|---|
| 0 | Not a usability problem | Reviewer preference only — drop it |
| 1 | Cosmetic — fix if time allows | Inconsistent capitalisation of button labels |
| 2 | Minor — low priority | No shortcut for a frequent action |
| 3 | Major — high priority | Save gives no feedback, users click repeatedly |
| 4 | Catastrophe — fix before release | Users cannot complete checkout on mobile |

Rate from three factors and say which drove the score: **frequency** (how many users hit it),
**impact** (how hard it is to overcome), **persistence** (one-time vs every time). Rate each finding
independently before comparing with others, and keep "violates heuristic" separate from "severity".

## Report Format
```markdown
# Heuristic Evaluation: <Product> — <date>
Scope: <users>, tasks: <list>, devices: <desktop 1440px, mobile 390px>. Evaluator: single (AI-assisted) review.

## Summary
- 3 severity-4, 5 severity-3, 9 lower findings. Biggest risk: <one sentence>.
- Top fixes: 1) … 2) … 3) …

## Findings
| ID | Task / screen | Heuristic | Issue | Evidence | Sev | Why (F/I/P) | Recommendation |
|----|---------------|-----------|-------|----------|-----|-------------|----------------|
| H-01 | Create project / dialog | 1 Visibility | No feedback after Create; dialog stays open ~3 s | ux-review/mobile/create-project/04-after-create.png | 3 | Every user, every time; causes double submits | Show a pending state on the button, close and toast on success |

## What works well
- …

## Limits and next steps
- One evaluator finds a fraction of issues; NN/g recommends 3–5 independent evaluators.
- Validate severity-3/4 findings with 5 users on the same tasks (see `ux-research`).
```

## Rules
- Evaluate the running product with real tasks; never review from code or a single static screenshot alone.
- Every finding names the heuristic, the exact location, evidence, a severity with reasons, and a concrete fix.
- One problem per finding; merge duplicates across screens into one finding with all locations.
- Describe observable problems, not taste ("CTA lacks contrast with the banner", not "ugly").
- Include positives so good patterns are kept during fixes.
- State the review's limits; do not present severity estimates as user data.

## Common Mistakes
- **Reviewing only the happy path**: also check empty, loading, error, offline, long content and mobile.
- **Everything is severity 3**: calibrate with the frequency/impact/persistence reasons and the examples above.
- **Vague fixes ("improve clarity")**: specify the change ("rename 'Provision' to 'Create workspace'").
- **Mixing accessibility conformance in**: log WCAG failures separately with criterion numbers via `accessibility-testing`.
- **Fixing while reviewing**: finish the evaluation first so priorities are set across all findings.

## Verify
- Every key task was attempted on each in-scope device, and blocked tasks are reported as findings.
- Each finding has a screenshot path that exists and shows the issue.
- Severity counts in the summary match the table; every severity 3–4 has a recommendation.
- A teammate can reproduce any finding from its location and evidence alone.
