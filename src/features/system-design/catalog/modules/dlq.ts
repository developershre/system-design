import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const dlqDefinition: ModuleDefinition = {
  type: 'dlq',
  label: 'Dead-Letter Queue (DLQ)',
  role: 'Quarantines failed async messages for safe replay',
  simpleAnalogy: 'Like an airport lost-and-found holding damaged parcels separately so the main conveyor belt keeps moving.',
  purpose:
    'Captures poisoned, malformed, or repeatedly failing queue jobs after N retries so main consumers never jam.',
  howItWorks:
    'Receives messages exceeding maxReceiveCount with error metadata, alerts engineers, and allows inspecting/re-driving fixed payloads.',
  whenToUse: [
    'Any production Queue or Event Stream handling payments, webhooks, or emails',
    'Preventing one corrupt payload from crashing worker pods in an infinite retry loop',
  ],
  connectsWith: ['Message Queue', 'Background Worker', 'Monitoring & Logs'],
  scalingTip:
    'Wire an alert whenever DLQ depth > 0 and build a one-click redrive script back into the source queue once patched.',
  examples: 'SQS Dead-Letter Queue, Kafka Dead-Letter Topic, BullMQ Failed Set',
  column: 4,
  category: 'core',
  accentClass: 'border-l-red-600',
  badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  customization: {
    fields: getConfigFieldsForType('dlq'),
    schema: getConfigSchemaForModule('dlq'),
  },
}
