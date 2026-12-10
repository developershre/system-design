import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_step_functionsDefinition: ModuleDefinition = {
  type: 'aws_step_functions',
  label: 'AWS Step Functions',
  role: 'Visual serverless state machine & saga orchestrator',
  simpleAnalogy: 'Like a durable flowchart engine guiding multi-step Lambda & ECS workflows with automatic retries and rollbacks.',
  purpose:
    'Coordinates multi-service workflows, parallel fan-out/map jobs, human approvals, and compensating transactions visually on AWS.',
  howItWorks:
    'Executes JSON/ASL state graphs across Lambda, ECS, SQS, and DynamoDB while checkpointing every state transition durably.',
  whenToUse: [
    'Multi-step order sagas, payment workflows, media transcoding, and ML pipelines',
    'Eliminating brittle glue queues and manual retry boilerplate across Lambdas',
  ],
  connectsWith: ['AWS EventBridge', 'Serverless Function (Lambda)', 'AWS NoSQL (DynamoDB)'],
  scalingTip:
    'Use Express Workflows for high-volume sub-5-minute orchestration and Standard Workflows for long-running audit-exact sagas.',
  examples: 'AWS Step Functions (Standard & Express Workflows)',
  column: 3,
  category: 'aws',
  accentClass: 'border-l-fuchsia-600',
  badgeClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  customization: {
    fields: getConfigFieldsForType('aws_step_functions'),
    schema: getConfigSchemaForModule('aws_step_functions'),
  },
}
