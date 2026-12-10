import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_kinesisDefinition: ModuleDefinition = {
  type: 'aws_kinesis',
  label: 'AWS Kinesis Streams',
  role: 'Real-time high-throughput partitioned event stream',
  simpleAnalogy: 'Like a multi-lane AWS river carrying millions of telemetry, clickstream, and log records in parallel.',
  purpose:
    'Serverless AWS event streaming platform for collecting, buffering, and replaying high-volume real-time clickstreams, IoT, and CDC data.',
  howItWorks:
    'Splits streams into ordered shards; producers ingest continuously while Lambda, Flink, or Firehose consume shards in real time.',
  whenToUse: [
    'Real-time analytics, clickstream pipelines, fraud detection, and log aggregation on AWS',
    'Ordered per-key streaming into Data Warehouses or S3 Data Lakes',
  ],
  connectsWith: ['AWS ECS / Fargate', 'Serverless Function (Lambda)', 'AWS File Bucket (S3)'],
  scalingTip:
    'Pick high-cardinality partition keys (like userId or deviceId) so no single Kinesis shard saturates at 1,000 writes/sec.',
  examples: 'Amazon Kinesis Data Streams, Kinesis Data Firehose, MSK',
  column: 3,
  category: 'aws',
  accentClass: 'border-l-purple-600',
  badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  customization: {
    fields: getConfigFieldsForType('aws_kinesis'),
    schema: getConfigSchemaForModule('aws_kinesis'),
  },
}
