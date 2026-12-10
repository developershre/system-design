import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_lambdaDefinition: ModuleDefinition = {
  type: 'aws_lambda',
  label: 'Serverless Function (Lambda)',
  role: 'Runs small code automatically on demand',
  simpleAnalogy: 'Like calling an Uber only when you need a ride instead of paying for a parked car 24/7.',
  purpose:
    'Runs single functions in the cloud without managing any servers—scales from zero to thousands instantly and bills only per millisecond.',
  howItWorks:
    'Wakes up when triggered by API Gateway, a Queue message, or a new S3 file upload, runs your function, and shuts back down automatically.',
  whenToUse: [
    'Webhooks, image thumbnails on upload, scheduled jobs, and bursty APIs',
    'Side projects or startups wanting zero server maintenance and low idle cost',
  ],
  connectsWith: ['API Gateway', 'AWS Message Queue (SQS/SNS)', 'AWS Fast NoSQL (DynamoDB)'],
  scalingTip:
    'Keep Lambda bundles small for faster cold starts, and use RDS Proxy if calling SQL databases under heavy burst traffic.',
  examples: 'AWS Lambda, Cloudflare Workers, Vercel Functions',
  column: 2,
  category: 'aws',
  accentClass: 'border-l-orange-500',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('aws_lambda'),
    schema: getConfigSchemaForModule('aws_lambda'),
  },
}
