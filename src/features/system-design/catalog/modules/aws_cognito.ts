import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_cognitoDefinition: ModuleDefinition = {
  type: 'aws_cognito',
  label: 'AWS Cognito / IAM',
  role: 'Managed user pools, OAuth2 & JWT identity',
  simpleAnalogy: 'Like an enterprise security badge office issuing verified JWT passes and enforcing role permissions.',
  purpose:
    'Handles sign-up, MFA, social SSO, OIDC/SAML federation, and short-lived JWT issuance integrated natively with AWS API Gateway.',
  howItWorks:
    'Verifies user credentials or external SSO, mints signed RS256 JWT tokens, and lets API Gateway/ALB authorize requests without hitting your DB.',
  whenToUse: [
    'Adding secure login, MFA, and social SSO to AWS web/mobile apps cleanly',
    'Offloading JWT validation directly onto AWS API Gateway authorizers',
  ],
  connectsWith: ['User App (Client)', 'AWS API Gateway', 'AWS ECS / Fargate'],
  scalingTip:
    'Verify Cognito JWKS public keys locally in gateway cache so auth checks add <2ms overhead per request.',
  examples: 'Amazon Cognito User Pools, AWS IAM Identity Center',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-amber-600',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('aws_cognito'),
    schema: getConfigSchemaForModule('aws_cognito'),
  },
}
