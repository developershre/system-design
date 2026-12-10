import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const circuit_breakerDefinition: ModuleDefinition = {
  type: 'circuit_breaker',
  label: 'Circuit Breaker Proxy',
  role: 'Trips fast on degraded downstreams to halt cascades',
  simpleAnalogy: 'Like a home electrical breaker cutting off one overloaded wire instantly so the whole building stays lit.',
  purpose:
    'Monitors upstream error rates and tail timeouts, opening the circuit cleanly to return fallbacks instead of queuing threads to death.',
  howItWorks:
    'Tracks sliding-window error % -> flips Open -> serves cached/degraded fallback -> probes periodically in Half-Open recovery state.',
  whenToUse: [
    'Calling flaky third-party payment, shipping, or LLM APIs synchronously',
    'Preventing slow database queries from exhausting every upstream API thread pool',
  ],
  connectsWith: ['Backend Server (Service)', 'Payment Processor', 'LLM / AI Gateway'],
  scalingTip:
    'Pair Circuit Breakers with bounded retries + jittered exponential backoff so recovering services aren’t crushed by thundering herds.',
  examples: 'Resilience4j, Envoy Outlier Detection, Polly, Istio',
  column: 2,
  category: 'core',
  accentClass: 'border-l-emerald-600',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('circuit_breaker'),
    schema: getConfigSchemaForModule('circuit_breaker'),
  },
}
