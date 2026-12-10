import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_wafDefinition: ModuleDefinition = {
  type: 'aws_waf',
  label: 'AWS WAF & Shield',
  role: 'Managed L7 firewall blocking bots, SQLi & DDoS',
  simpleAnalogy: 'Like an automated AWS bouncer stopping malicious bots and injection attacks right at CloudFront’s gate.',
  purpose:
    'Inspects HTTP/S requests at CloudFront or ALB using managed rule groups, IP reputation lists, geo-blocking, and rate-based rules.',
  howItWorks:
    'Evaluates incoming request signatures and burst rates before traffic ever wakes up API Gateway, Lambda, or ECS.',
  whenToUse: [
    'Protecting public AWS APIs and storefronts against credential stuffing, DDoS, and OWASP Top-10 exploits',
    'Blocking abusive scrapers before they drain downstream compute/LLM quotas',
  ],
  connectsWith: ['AWS Global CDN (CloudFront)', 'AWS API Gateway', 'AWS Load Balancer (ALB)'],
  scalingTip:
    'Attach WAF directly at CloudFront edge rather than only at origin ALBs so malicious floods drop before entering your VPC.',
  examples: 'AWS WAF, AWS Shield Advanced, AWS Firewall Manager',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-red-600',
  badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  customization: {
    fields: getConfigFieldsForType('aws_waf'),
    schema: getConfigSchemaForModule('aws_waf'),
  },
}
