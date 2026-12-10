# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## AI provider setup (Gemini)

The `/api/generate` endpoint uses Google Gemini. Create a key in
[Google AI Studio](https://aistudio.google.com/apikey), add it to `.env`, and start the
development server:

```bash
cp .env.example .env
# Set GEMINI_API_KEY in .env
npm run dev
```

`GEMINI_MODEL` optionally selects a model; otherwise the server uses its default and
configured fallbacks. Live responses include the provider and model used. Free-tier
Gemini quotas are tracked per model, so when the selected model is out of daily quota
the server automatically walks its fallback model list before reporting the rate limit.

Generation requests are limited to 5 per client per minute, with at most 2 Gemini
generations running concurrently, 8 waiting globally, and 2 waiting per client. Each
Gemini model attempt has a 90-second timeout and the whole fallback walk is capped at
150 seconds of wall clock; rejected requests include a `Retry-After` header.
The limiter and queue are held in process memory, so limits are per server instance and
are not shared across a horizontally scaled or serverless deployment.

Generated designs carry per-component tuning: the model may return a `config` object
using only the fields each component type exposes (for example load-balancer routing,
queue delivery mode, database sharding — never scaling on the client or DNS). Values
are clamped and validated against the shared field registry before hydration.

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
