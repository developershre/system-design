import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_s3Definition: ModuleDefinition = {
  type: 'aws_s3',
  label: 'AWS File Bucket (S3)',
  role: 'Unlimited cloud storage for files & backups',
  simpleAnalogy: 'Like an infinitely expandable storage warehouse that virtually never loses a single file.',
  purpose:
    'Amazon’s ultra-durable cloud object storage (99.999999999% durability) for media uploads, websites, backups, and data lakes.',
  howItWorks:
    'Stores files inside named Buckets and can automatically fire a Lambda or SQS event the instant a new photo or CSV lands.',
  whenToUse: [
    'User photos, videos, PDFs, static frontends, and database backups on AWS',
    'Triggering automated pipelines whenever users upload new files',
  ],
  connectsWith: ['AWS Global CDN (CloudFront)', 'Serverless Function (Lambda)', 'User App (Client)'],
  scalingTip:
    'Enable Lifecycle rules to automatically move old unused files to S3 Glacier after 90 days to slash monthly cloud bills.',
  examples: 'Amazon S3 Standard, S3 Intelligent-Tiering, S3 Glacier',
  column: 4,
  category: 'aws',
  accentClass: 'border-l-red-500',
  badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  customization: {
    fields: getConfigFieldsForType('aws_s3'),
    schema: getConfigSchemaForModule('aws_s3'),
  },
}
