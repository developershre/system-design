import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const rate_limiterDefinition: ModuleDefinition = {
  type: 'rate_limiter',
  label: 'Rate Limiter',
  role: 'Protects APIs from traffic bursts & abuse (429)',
  simpleAnalogy: 'Like a metered highway ramp letting steady cars merge while holding back sudden traffic floods.',
  purpose:
    'Enforces per-user, per-IP, or per-tenant Token Bucket / Sliding Window quotas before expensive compute or DB work starts.',
  howItWorks:
    'Checks atomic counters in Redis or gateway memory and immediately sheds excess requests with HTTP 429 Too Many Requests + Retry-After.',
  whenToUse: [
    'Preventing noisy-neighbor API abuse, credential stuffing, and LLM token exhaustion',
    'Enforcing SaaS plan tiers (Free 60 req/min vs Enterprise 10,000 req/min)',
  ],
  connectsWith: ['API Gateway', 'Cache (Redis)', 'Backend Server (Service)'],
  scalingTip:
    'Use Lua atomic Sliding Window or Token Bucket scripts in Redis/ElastiCache to avoid race conditions across API nodes.',
  examples: 'Redis Rate Limit, Envoy RateLimit, Upstash Ratelimit, Cloudflare Rules',
  column: 1,
  category: 'core',
  accentClass: 'border-l-amber-500',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('rate_limiter'),
    schema: getConfigSchemaForModule('rate_limiter'),
  },
}
