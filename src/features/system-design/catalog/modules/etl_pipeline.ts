import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const etl_pipelineDefinition: ModuleDefinition = {
  type: 'etl_pipeline',
  label: 'Batch / Stream ETL',
  role: 'Transforms & loads events into warehouses & lakes',
  simpleAnalogy: 'Like a clean refinery filtering, enriching, and compressing raw logs into tidy analytical tables.',
  purpose:
    'Cleans, deduplicates, joins, and compacts streaming or micro-batch operational data before loading into Warehouses or S3 Parquet.',
  howItWorks:
    'Consumes streams/CDC events in Spark/Flink/dbt stages, normalizes schemas, and writes partitioned Parquet/Iceberg tables.',
  whenToUse: [
    'Turning raw clickstream/order logs into daily business metrics and ML training datasets',
    'Enforcing schema contracts and GDPR PII redaction before analytics storage',
  ],
  connectsWith: ['Live Event Stream', 'Data Warehouse (OLAP)', 'File Storage (S3)'],
  scalingTip:
    'Compact small JSON stream files into ~128MB–512MB columnar Parquet blocks to make warehouse queries 10× faster.',
  examples: 'Apache Flink, Spark Streaming, dbt, AWS Glue',
  column: 4,
  category: 'core',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('etl_pipeline'),
    schema: getConfigSchemaForModule('etl_pipeline'),
  },
}
