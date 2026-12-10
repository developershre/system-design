import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const llm_gatewayDefinition: ModuleDefinition = {
  type: 'llm_gateway',
  label: 'LLM / AI Gateway',
  role: 'Routes AI prompts, token quotas & semantic cache',
  simpleAnalogy: 'Like an intelligent air-traffic controller balancing OpenRouter, Claude, and GPT models with cost caps and caching.',
  purpose:
    'Centralizes multi-provider LLM API calls with automatic model fallbacks, semantic prompt caching, PII guardrails, and per-tenant token budgets.',
  howItWorks:
    'Checks prompt cache -> enforces token rate limits -> routes to primary/fallback LLM provider -> streams tokens and logs cost metrics.',
  whenToUse: [
    'Production AI apps needing automatic fallback if one model provider rate-limits or goes down',
    'Cutting AI inference bills and latency via semantic prompt caching and model routing',
  ],
  connectsWith: ['Backend Server (Service)', 'AI Assistant (LLM Agent)', 'Cache (Redis)'],
  scalingTip:
    'Route simple classification/JSON tasks to small fast models and reserve heavy frontier models only for complex reasoning.',
  examples: 'OpenRouter, LiteLLM Proxy, Cloudflare AI Gateway, Portkey',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-violet-600',
  badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  customization: {
    fields: getConfigFieldsForType('llm_gateway'),
    schema: getConfigSchemaForModule('llm_gateway'),
  },
}
