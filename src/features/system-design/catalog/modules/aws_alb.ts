import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_albDefinition: ModuleDefinition = {
  type: 'aws_alb',
  label: 'AWS Load Balancer (ALB)',
  role: 'Routes L7 HTTP/gRPC traffic across AWS targets',
  simpleAnalogy: 'Like an intelligent highway interchange directing /api and /auth lanes evenly to healthy servers.',
  purpose:
    'Elastic Layer-7 Application Load Balancer spreading HTTP/HTTPS/gRPC traffic across ECS tasks, EC2 instances, or Lambda.',
  howItWorks:
    'Inspects host headers and URL paths, runs continuous target health checks, and removes unhealthy targets automatically across Availability Zones.',
  whenToUse: [
    'Fronting ECS Fargate services, EC2 Auto Scaling groups, or Kubernetes Ingress on AWS',
    'Blue/green or canary weighted deployments across target groups',
  ],
  connectsWith: ['AWS API Gateway', 'AWS ECS / Fargate', 'AWS Private Network (VPC)'],
  scalingTip:
    'Enable slow-start mode on new target groups so freshly booted containers warm up caches before taking full traffic.',
  examples: 'AWS Application Load Balancer (ALB), Network Load Balancer (NLB)',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-teal-500',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('aws_alb'),
    schema: getConfigSchemaForModule('aws_alb'),
  },
}
