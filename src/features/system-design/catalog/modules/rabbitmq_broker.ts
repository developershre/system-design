import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const rabbitmq_brokerDefinition: ModuleDefinition = {
  type: 'rabbitmq_broker',
  label: 'RabbitMQ (AMQP Broker)',
  role: 'Smart routing-key queue & priority job broker',
  simpleAnalogy: 'Like a precision mail sorting office using topic rules and priority chutes for critical background jobs.',
  purpose:
    'Mature AMQP/MQTT message broker supporting complex topic/fanout/header exchanges, per-message TTL, and native priority queues.',
  howItWorks:
    'Publishers send to Exchanges; binding rules route messages into durable Quorum Queues acknowledged explicitly by workers.',
  whenToUse: [
    'Complex task routing, priority lanes, delayed retries, and RPC work queues',
    'Microservices needing fine-grained per-message acknowledgments rather than log replay',
  ],
  connectsWith: ['Backend Server (Service)', 'Background Worker', 'Dead-Letter Queue (DLQ)'],
  scalingTip:
    'Use Quorum Queues instead of Classic Mirrored Queues for Raft-backed durability and cap prefetch counts per worker.',
  examples: 'RabbitMQ Quorum Queues, CloudAMQP, LavinMQ',
  column: 3,
  category: 'core',
  accentClass: 'border-l-orange-600',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('rabbitmq_broker'),
    schema: getConfigSchemaForModule('rabbitmq_broker'),
  },
}
