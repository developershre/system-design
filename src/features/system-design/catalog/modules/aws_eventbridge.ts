import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_eventbridgeDefinition: ModuleDefinition = {
  type: 'aws_eventbridge',
  label: 'AWS EventBridge',
  role: 'Serverless content-based event router & bus',
  simpleAnalogy: 'Like a smart postal sorting hub inspecting each event’s JSON envelope and routing it to matching targets.',
  purpose:
    'Decouples AWS microservices and SaaS webhooks by filtering JSON events with rules and routing cleanly to Lambda, SQS, or Step Functions.',
  howItWorks:
    'Producers publish domain events onto one Event Bus; rule patterns route matching events without producers knowing any downstream consumers.',
  whenToUse: [
    'Event-driven microservice choreography and SaaS webhook ingestion on AWS',
    'Fan-out filtering where different services only care about specific event types',
  ],
  connectsWith: ['AWS ECS / Fargate', 'Serverless Function (Lambda)', 'AWS Step Functions'],
  scalingTip:
    'Enable Event Archive & Replay on critical domain buses so missed events can be reprocessed safely after bug fixes.',
  examples: 'Amazon EventBridge Bus, EventBridge Pipes, Scheduler',
  column: 3,
  category: 'aws',
  accentClass: 'border-l-pink-600',
  badgeClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  customization: {
    fields: getConfigFieldsForType('aws_eventbridge'),
    schema: getConfigSchemaForModule('aws_eventbridge'),
  },
}
