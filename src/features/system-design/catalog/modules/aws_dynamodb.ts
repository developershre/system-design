import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_dynamodbDefinition: ModuleDefinition = {
  type: 'aws_dynamodb',
  label: 'AWS Fast NoSQL (DynamoDB)',
  role: 'Serverless key-value DB built for huge traffic',
  simpleAnalogy: 'Like a massive wall of numbered lockers where opening locker #8421 takes 5ms whether there are 100 or 100 million lockers.',
  purpose:
    'Fully serverless AWS NoSQL database delivering consistent single-digit millisecond speed at virtually unlimited scale.',
  howItWorks:
    'Automatically spreads keys across solid-state partitions by Partition Key, scaling capacity up and down transparently.',
  whenToUse: [
    'Shopping carts, user sessions, high-speed leaderboards, and IoT/event logs',
    'Serverless AWS Lambda apps that need zero connection-pool headaches',
  ],
  connectsWith: ['Serverless Function (Lambda)', 'Server', 'Live Event Stream'],
  scalingTip:
    'Design your Partition Keys up front around your exact access patterns so hot keys never throttle one partition.',
  examples: 'Amazon DynamoDB, DynamoDB Streams, DAX Cache',
  column: 4,
  category: 'aws',
  accentClass: 'border-l-indigo-600',
  badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  customization: {
    fields: getConfigFieldsForType('aws_dynamodb'),
    schema: getConfigSchemaForModule('aws_dynamodb'),
  },
}
