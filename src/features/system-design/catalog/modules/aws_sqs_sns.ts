import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_sqs_snsDefinition: ModuleDefinition = {
  type: 'aws_sqs_sns',
  label: 'AWS Message Queue (SQS/SNS)',
  role: 'Cloud mailbox & broadcast alert system',
  simpleAnalogy: 'Like an office mailroom (SNS) copying memos into each department’s secure inbox (SQS).',
  purpose:
    'Managed AWS messaging: SNS broadcasts one event to many subscribers, while SQS holds each job safely until a Lambda or Server finishes it.',
  howItWorks:
    'Order Server publishes “OrderPaid” to SNS -> SNS delivers copies into Billing SQS, Email SQS, and Analytics SQS reliably.',
  whenToUse: [
    'Reliable background jobs and event fan-out inside AWS without running Kafka',
    'Decoupling payment webhooks from slow email/invoice workers',
  ],
  connectsWith: ['Server', 'Serverless Function (Lambda)', 'Background Job Worker'],
  scalingTip:
    'Always attach an SQS Dead-Letter Queue (DLQ) with maxReceiveCount=3 so failed messages can be replayed after fixing bugs.',
  examples: 'AWS SQS Standard/FIFO, Amazon SNS, EventBridge',
  column: 3,
  category: 'aws',
  accentClass: 'border-l-fuchsia-500',
  badgeClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  customization: {
    fields: getConfigFieldsForType('aws_sqs_sns'),
    schema: getConfigSchemaForModule('aws_sqs_sns'),
  },
}
