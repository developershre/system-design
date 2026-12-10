import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_redshiftDefinition: ModuleDefinition = {
  type: 'aws_redshift',
  label: 'AWS Redshift (OLAP)',
  role: 'Petabyte-scale columnar AWS data warehouse',
  simpleAnalogy: 'Like an ultra-wide AWS supercomputer vault built purely for crunching billions of analytics rows.',
  purpose:
    'Massively parallel columnar data warehouse running fast BI dashboards, revenue reports, and S3 data lake queries via Redshift Spectrum.',
  howItWorks:
    'Ingests compacted event batches from Kinesis Firehose, S3, or Glue and scans only requested columns across distributed compute slices.',
  whenToUse: [
    'Company-wide SQL analytics, cohort reporting, and executive dashboards on AWS',
    'Joining historical operational tables directly against S3 Parquet data lakes',
  ],
  connectsWith: ['AWS Kinesis Streams', 'AWS File Bucket (S3)', 'Batch / Stream ETL'],
  scalingTip:
    'Batch writes via COPY from S3 rather than row-by-row INSERT statements so Redshift keeps peak query speed.',
  examples: 'Amazon Redshift Serverless, Redshift RA3, Redshift Spectrum',
  column: 4,
  category: 'aws',
  accentClass: 'border-l-indigo-600',
  badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  customization: {
    fields: getConfigFieldsForType('aws_redshift'),
    schema: getConfigSchemaForModule('aws_redshift'),
  },
}
