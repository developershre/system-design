import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_secrets_managerDefinition: ModuleDefinition = {
  type: 'aws_secrets_manager',
  label: 'AWS Secrets Manager / KMS',
  role: 'Managed secret rotation & KMS encryption keys',
  simpleAnalogy: 'Like an automated bank vault on AWS that rotates your database passwords cleanly on schedule.',
  purpose:
    'Stores DB credentials, OAuth client secrets, and KMS cryptographic keys with automatic rotation and fine-grained IAM access logs.',
  howItWorks:
    'ECS, Lambda, and EKS fetch short-lived secrets over IAM-authenticated TLS calls without baking passwords into env files or images.',
  whenToUse: [
    'Securing RDS passwords, Stripe/OpenRouter API keys, and envelope encryption on AWS',
    'Compliance workflows requiring automatic 30/90-day credential rotation',
  ],
  connectsWith: ['AWS ECS / Fargate', 'Serverless Function (Lambda)', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Cache retrieved secrets inside Lambda/ECS RAM with a 5-minute TTL to avoid per-request Secrets Manager API calls.',
  examples: 'AWS Secrets Manager, AWS KMS, SSM Parameter Store',
  column: 5,
  category: 'aws',
  accentClass: 'border-l-amber-600',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('aws_secrets_manager'),
    schema: getConfigSchemaForModule('aws_secrets_manager'),
  },
}
