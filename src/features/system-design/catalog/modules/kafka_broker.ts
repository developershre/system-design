import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const kafka_brokerDefinition: ModuleDefinition = {
  type: 'kafka_broker',
  label: 'Apache Kafka Cluster',
  role: 'Distributed partitioned pub-sub event commit log',
  simpleAnalogy: 'Like a multi-track high-speed freight railway storing every event permanently in order for multiple teams.',
  purpose:
    'High-throughput distributed event log powering real-time microservices, CDC pipelines, stream processing, and replayable event sourcing.',
  howItWorks:
    'Appends records cleanly to partitioned topic logs across brokers; independent Consumer Groups track their own read offsets at scale.',
  whenToUse: [
    'Decoupling high-volume services (>50k events/s) with strict partition key ordering',
    'Sharing one event stream simultaneously across Search, Analytics, Fraud, and Billing',
  ],
  connectsWith: ['Backend Server (Service)', 'CDC Connector (Debezium)', 'Batch / Stream ETL'],
  scalingTip:
    'Pre-size topic partitions generously (e.g. 12–32) because consumer group parallelism cannot exceed partition count.',
  examples: 'Apache Kafka, Confluent Cloud, Redpanda, Amazon MSK',
  column: 3,
  category: 'core',
  accentClass: 'border-l-slate-700',
  badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  customization: {
    fields: getConfigFieldsForType('kafka_broker'),
    schema: getConfigSchemaForModule('kafka_broker'),
  },
}
