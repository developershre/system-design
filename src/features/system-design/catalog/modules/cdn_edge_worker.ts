import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cdn_edge_workerDefinition: ModuleDefinition = {
  type: 'cdn_edge_worker',
  label: 'Edge Compute (Workers)',
  role: 'Runs serverless JS/Wasm logic at 300+ global POPs',
  simpleAnalogy: 'Like placing a mini smart server in every neighborhood city instead of flying every request to one HQ.',
  purpose:
    'Executes sub-5ms auth checks, feature-flag routing, bot filtering, and HTML personalization right at global CDN edge nodes.',
  howItWorks:
    'Spawns zero-cold-start V8/Wasm isolates close to the user, reading edge KV stores or forwarding clean requests to origin.',
  whenToUse: [
    'Low-latency A/B testing, geo-redirects, JWT verification, and edge SSR',
    'Absorbing read-heavy metadata traffic globally without hitting central servers',
  ],
  connectsWith: ['User App (Client)', 'CDN / Edge Network', 'API Gateway'],
  scalingTip:
    'Keep edge worker bundles lightweight and avoid multiple sequential origin round-trips from inside the edge.',
  examples: 'Cloudflare Workers, Fastly Compute, Vercel Edge, Lambda@Edge',
  column: 0,
  category: 'core',
  accentClass: 'border-l-amber-500',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('cdn_edge_worker'),
    schema: getConfigSchemaForModule('cdn_edge_worker'),
  },
}
