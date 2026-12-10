import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const queueDefinition: ModuleDefinition = {
  type: 'queue',
  label: 'Task Queue',
  role: 'Safe waiting line for background jobs',
  simpleAnalogy: 'Like a ticket printer at a busy coffee shop so baristas make drinks in order without dropping orders.',
  purpose:
    'Buffers sudden spikes in work and guarantees slow jobs get processed cleanly by Background Workers with automatic retries.',
  howItWorks:
    'Your Server drops a small job message into the Queue in ~2ms and immediately replies “Success!” to the user while Workers finish the rest.',
  whenToUse: [
    'Absorbing flash-sale traffic bursts without crashing downstream databases',
    'Ensuring emails, webhooks, and order updates retry safely if a server hiccups',
  ],
  connectsWith: ['Server', 'Background Job Worker', 'Alerts (Email / Push / SMS)'],
  scalingTip:
    'Configure a Dead-Letter Queue (DLQ) so poison jobs that fail 5 times get moved aside for inspection instead of blocking healthy jobs.',
  examples: 'RabbitMQ, BullMQ, AWS SQS, Google Pub/Sub',
  column: 3,
  category: 'core',
  accentClass: 'border-l-orange-500',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('queue'),
    schema: getConfigSchemaForModule('queue'),
  },
}
