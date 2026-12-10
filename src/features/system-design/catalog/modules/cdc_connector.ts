import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cdc_connectorDefinition: ModuleDefinition = {
  type: 'cdc_connector',
  label: 'CDC Connector (Debezium)',
  role: 'Streams database WAL changes cleanly to events',
  simpleAnalogy: 'Like an automatic camera filming every committed row change in your DB ledger and publishing it to Kafka.',
  purpose:
    'Captures committed inserts/updates/deletes directly from database Write-Ahead Logs (WAL) without dual-write inconsistencies.',
  howItWorks:
    'Reads Postgres logical replication or MySQL binlog events continuously and emits ordered event messages into Kafka or Kinesis.',
  whenToUse: [
    'Keeping Search indexes, Cache invalidations, and Data Warehouses strictly in sync with SQL DBs',
    'Implementing the Transactional Outbox pattern safely with zero lost events',
  ],
  connectsWith: ['PostgreSQL (SQL DB)', 'Live Event Stream', 'Search Engine'],
  scalingTip:
    'Use an Outbox table with CDC so domain events only publish if the database transaction genuinely committed.',
  examples: 'Debezium, Kafka Connect, AWS DMS, Maxwell’s Daemon',
  column: 3,
  category: 'core',
  accentClass: 'border-l-emerald-600',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('cdc_connector'),
    schema: getConfigSchemaForModule('cdc_connector'),
  },
}
