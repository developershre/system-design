# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## AI provider setup (OpenRouter)

The `/api/generate` endpoint runs on three interchangeable backends:

| Env | Provider | Notes |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | [OpenRouter](https://openrouter.ai/keys) | **Recommended.** One key, every free model. |
| `GEMINI_API_KEY` | Google Gemini | Alternative provider. |
| `AI_PROVIDER=openrouter` \| `gemini` | Force a provider | Default is auto: OpenRouter wins if its key is set. |

```bash
cp .env.example .env   # then paste your key
OPENROUTER_API_KEY=sk-or-v1-...
npm run dev
```

With `OPENROUTER_FREE_ONLY=true` (the default) the server fetches OpenRouter's model
catalog, keeps only free (`:free` / $0) text models, ranks them by JSON-reliability and
context window, and walks down that list until one returns a valid architecture. It also
falls back to OpenRouter's `openrouter/free` router, so a single key covers the whole free
tier — no per-model keys or credits needed.

- `OPENROUTER_MODEL=model-a,model-b` — pin model(s) to try first (comma separated).
- `OPENROUTER_FREE_ONLY=false` — allow paid models too (spends your credit balance).

Live responses include `provider` and `model`, shown as a badge next to the generated
summary so you can see which free model produced the design.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
