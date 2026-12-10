# AlgoCanvas Project Guide

Use this guide as the product and implementation brief when recreating AlgoCanvas in another app or framework. Treat the feature requirements and interaction behavior as the source of truth; adapt the implementation details to the target platform.

## Copy-ready build brief

Create **AlgoCanvas**, a polished, responsive interactive course for learning data structures and algorithms (DSA). It should let learners browse algorithm challenges, edit and run JavaScript solutions, watch a step-by-step visualization of execution, and compare correctness and efficiency with an optimal solution.

Build two connected views:

1. **Course catalog** — a welcoming dashboard with course progress, a recommended next problem, search and filters, and a browsable set of problem cards.
2. **Execution studio** — a resizable workspace with the selected problem and JavaScript editor on the left, an interactive algorithm visualizer on the upper right, and effectiveness/performance and test results on the lower right.

Use a calm, dense developer-tool aesthetic: Geist-like sans-serif typography, a dark default theme with a light-theme toggle, subtle borders, rounded cards, compact labels, and clear semantic colors. Use amber for active work, blue for comparisons, green for successful results, and red for errors. Make the layout responsive and usable on touch screens and with a keyboard.

Implement real state and interactions, not static mockups. Persist edited code and learner progress locally. Include meaningful empty, loading, and error states where appropriate. Do not claim measurements or complexity results that the implementation has not actually computed. Execute learner code with appropriate isolation and resource limits for the target platform.

## Product requirements

### Course catalog

- Display the AlgoCanvas name and a short description of the interactive course.
- Show overall completion, solved and optimal counts, and average best efficiency score when available.
- Feature a recommended next unsolved problem, with a clear action to open it.
- Include search across problem title, category, tagline/pattern, and target Big-O.
- Filter by category and difficulty, with an obvious way to reset filters.
- Present each challenge with its number, title, short description, category, difficulty, target time complexity, progress state, and a small preview appropriate to its visualizer.
- Support an empty-results state when no problems match.
- Provide a light/dark theme toggle.

### Execution studio

- Provide navigation back to the catalog, previous/next problem controls, and a problem selector.
- Show solved-course progress and a theme toggle in the header.
- On the left, show a collapsible problem brief with examples, constraints, target time and space complexity, and progressive hints.
- Provide an editable JavaScript code editor with line numbers, syntax highlighting, bracket matching, and completion where supported.
- Include **Run & Visualize**, **Live Sync** (debounced automatic execution), **Load Optimal**, and **Reset** controls.
- Show execution logs and errors in a console area.
- On the right, visualize algorithm steps and provide play/pause, step navigation, a scrubber, and playback-speed control.
- Allow relevant inputs to be adjusted interactively. Examples include randomizing arrays, cycling a search target, editing grid walls, and changing a tree-search target.
- Provide resizable editor/canvas and canvas/metrics splits on larger screens; use a usable stacked layout on smaller screens.
- Include a performance view with detected versus target complexity, an efficiency score/verdict, operation counts, runtime projections at larger input sizes, and an empirical scaling chart where sufficient data exists.
- Include a tests view showing each test's pass/fail state, input, expected and actual output, operation count, runtime, and any error.

### Challenge set

Seed the catalog with at least these eight challenges, covering multiple visualization types:

| Challenge | Category | Difficulty | Visualizer |
| --- | --- | --- | --- |
| Binary Search | Searching | Easy | Array search |
| Min in Rotated Sorted Array | Searching | Medium | Array search |
| Two Sum | Arrays & Hashing | Easy | Hash map and array |
| Maximum Subarray (Kadane's) | Dynamic Programming | Medium | Array |
| In-Place Array Sorting | Sorting | Medium | Sorting bars |
| Container With Most Water | Two Pointers | Medium | Water container |
| Binary Tree Search (BFS vs DFS) | Trees | Medium | Tree |
| Shortest Path in Grid (BFS) | Graphs | Medium | Grid |

Each challenge should define its prompt, examples, constraints, hints, starter and optimal solutions, default arguments, automated test cases, target complexity, and input sizes for scaling comparisons.

## Interaction and data behavior

- Keep selected problem, source code, custom inputs, trace, test results, analysis, playback state, and per-problem progress in app state.
- Preserve code separately for each problem; initialize missing code from that problem's starter solution.
- Persist code and progress between visits using the target platform's local persistence mechanism.
- When code or input changes, recalculate the trace, tests, and analysis. Debounce live-sync execution to avoid running on every keystroke.
- A trace should provide ordered steps and snapshots for the visualizer, with a human-readable description and operation statistics.
- Playback should stop at the final step; replaying from the end should restart at the beginning.
- Mark a problem solved only when all its tests pass. Track whether the solution meets the target complexity and retain its best passing efficiency score.
- Keep error feedback visible and distinguish syntax/runtime failures from failing test assertions.
- Treat user code and displayed output as untrusted. Prefer a worker or equivalent isolated runtime, impose time and memory limits where supported, and do not expose host application capabilities to learner code.
- If exact asymptotic complexity cannot be inferred reliably, label it as an estimate and avoid presenting a guess as a guaranteed result.

## Suggested architecture

Keep the app organized around separable responsibilities:

- **Problem definitions:** typed data for prompts, examples, hints, code, tests, inputs, scaling generators, and visualizer type.
- **Execution engine:** run a solution, collect trace events and operation counts, evaluate tests, and estimate complexity/runtime.
- **Catalog view:** search, filter, progress summary, recommendation, and problem cards.
- **Studio view:** navigation, editor/brief, visualizer, and performance/test panels.
- **Visualizer components:** array/search/sorting, two-sum, water-container, tree, and grid renderers driven by trace steps.
- **Shared UI:** buttons, badges, cards, tabs, selectors, tooltips, scroll areas, and theme tokens.
- **Persistence:** versioned local keys for per-problem code and progress; handle unavailable or invalid stored data gracefully.

If using the original web stack, a suitable baseline is React, TypeScript, Vite, Tailwind CSS, shadcn-style UI primitives, Lucide icons, CodeMirror, and localStorage. For another platform, use equivalent native UI, editor, persistence, and isolated execution capabilities.

## Visual and responsive direction

- Make the studio feel like a compact IDE: thin separators, subtle card backgrounds, small readable controls, and monospace code/data.
- Use a two-column studio at desktop widths. The editor occupies roughly 44% of the width initially; the visualizer and metrics share the rest.
- Allow users to drag split handles and double-click to restore their default position.
- Stack studio panels on smaller screens without clipping controls or making the editor unusably short.
- Keep the catalog centered with a readable maximum width; let cards and filters adapt to narrow viewports.
- Use clear focus indicators, semantic buttons, accessible labels for icon-only controls, and sufficient text/color contrast.

## Acceptance checklist

- [ ] A learner can search and filter the challenge catalog, then open a problem in the studio.
- [ ] The brief, examples, hints, starter code, and optimal solution correspond to the selected problem.
- [ ] Editing code and running it updates trace output, tests, and performance information.
- [ ] Playback controls, speed, and step navigation keep the visualization and step description synchronized.
- [ ] Interactive input controls trigger an updated run and visualization.
- [ ] Passing every test updates solved progress; an optimal solution updates optimal status.
- [ ] Code and progress remain after reloading the app.
- [ ] Theme switching works in both views and remains visually consistent.
- [ ] The studio remains usable on desktop and narrow/mobile screens.
- [ ] Execution failures and test failures are clearly surfaced, and learner code cannot freely access the host application.

## Original project map

When using this guide alongside the source project, these files are useful references:

- `src/App.tsx` — app state, navigation, persistence, playback, and studio layout.
- `src/components/CourseCatalogPage.tsx` — catalog, filters, progress, and recommendations.
- `src/components/CodeEditorPane.tsx` — problem brief and editor controls.
- `src/components/VisualizerCanvas.tsx` — step playback and visualizer rendering.
- `src/components/EffectivenessPanel.tsx` — complexity, projections, chart, and test results.
- `src/data/problems.ts` and `src/types/dsa.ts` — challenge content and shared data types.
- `src/engine/tracer.ts` — execution tracing, test evaluation, and analysis.
- `src/index.css` — theme tokens, typography, and shared styling.
