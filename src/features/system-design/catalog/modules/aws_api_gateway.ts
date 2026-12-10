import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_api_gatewayDefinition: ModuleDefinition = {
  type: 'aws_api_gateway',
  label: 'AWS API Gateway',
  role: 'Managed REST, HTTP & WebSocket API edge proxy',
  simpleAnalogy: 'Like a cloud receptionist checking API keys, enforcing quotas, and routing every call cleanly to Lambda or ECS.',
  purpose:
    'Fully managed AWS entry door for REST, HTTP, and WebSocket APIs with built-in Cognito/JWT auth, throttling, and caching.',
  howItWorks:
    'Terminates TLS at the AWS edge, verifies auth tokens and usage plans, and forwards payloads directly to Lambda, ALB, or EventBridge.',
  whenToUse: [
    'Exposing serverless Lambda or ECS microservices publicly with zero proxy maintenance',
    'Enforcing per-client API keys, burst limits, and WebSocket connections on AWS',
  ],
  connectsWith: ['AWS Global CDN (CloudFront)', 'Serverless Function (Lambda)', 'AWS Cognito / IAM'],
  scalingTip:
    'Prefer HTTP APIs over REST APIs where advanced transformations aren’t needed—HTTP APIs cut cost by ~70% and lower latency.',
  examples: 'Amazon API Gateway (HTTP / REST / WebSocket)',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-violet-500',
  badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  customization: {
    fields: getConfigFieldsForType('aws_api_gateway'),
    schema: getConfigSchemaForModule('aws_api_gateway'),
  },
}
