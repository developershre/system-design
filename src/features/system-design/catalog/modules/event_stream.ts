import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const event_streamDefinition: ModuleDefinition = {
  type: 'event_stream',
  label: 'Live Event Stream',
  role: 'High-speed broadcast pipe for app activity',
  simpleAnalogy: 'Like a live radio broadcast where many departments tune in to hear every order placed in real time.',
  purpose:
    'Records a continuous, replayable timeline of events (clicks, orders, sensor ticks) that multiple independent apps can read at once.',
  howItWorks:
    'Producers append events to partitioned logs; Analytics, Search, Billing, and Notifications each read the same stream at their own pace.',
  whenToUse: [
    'Real-time clickstreams, fraud monitoring, and live data syncing across teams',
    'Connecting many microservices without them calling each other directly',
  ],
  connectsWith: ['Server', 'Analytics Warehouse', 'Search Engine', 'AI Assistant (LLM Agent)'],
  scalingTip:
    'Choose your partition key carefully (like user_id or order_id) so events stay ordered while consumers scale in parallel.',
  examples: 'Apache Kafka, Redpanda, AWS Kinesis, Confluent',
  column: 3,
  category: 'core',
  accentClass: 'border-l-orange-600',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('event_stream'),
    schema: getConfigSchemaForModule('event_stream'),
  },
}
