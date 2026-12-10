import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_ecsDefinition: ModuleDefinition = {
  type: 'aws_ecs',
  label: 'AWS ECS / Fargate',
  role: 'Serverless Docker container orchestration on AWS',
  simpleAnalogy: 'Like running your Docker containers on autopilot—AWS supplies and scales the servers invisibly.',
  purpose:
    'Runs containerized APIs and workers on AWS without managing Kubernetes control planes or patching EC2 OS hosts.',
  howItWorks:
    'Schedules task definitions across Availability Zones on Fargate or EC2 capacity providers and auto-scales tasks based on CPU or SQS queue depth.',
  whenToUse: [
    'Teams wanting Docker microservice scale with minimal DevOps overhead',
    'Long-running APIs, WebSockets, or batch workers exceeding Lambda’s 15-minute limit',
  ],
  connectsWith: ['AWS Load Balancer (ALB)', 'AWS ElastiCache', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Combine Fargate Spot for async background worker services with On-Demand tasks for latency-sensitive APIs.',
  examples: 'Amazon ECS, AWS Fargate, AWS App Runner',
  column: 2,
  category: 'aws',
  accentClass: 'border-l-orange-500',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('aws_ecs'),
    schema: getConfigSchemaForModule('aws_ecs'),
  },
}
