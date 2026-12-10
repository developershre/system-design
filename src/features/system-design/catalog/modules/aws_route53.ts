import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_route53Definition: ModuleDefinition = {
  type: 'aws_route53',
  label: 'AWS Route 53 DNS',
  role: 'Global cloud DNS & latency-based failover routing',
  simpleAnalogy: 'Like an intelligent GPS directing global users to the fastest healthy AWS region automatically.',
  purpose:
    'Highly available authoritative DNS service with latency, geo-proximity, weighted, and health-checked failover routing.',
  howItWorks:
    'Resolves domain names at edge DNS resolvers worldwide and shifts traffic automatically away from unhealthy regional ALBs or CloudFront distributions.',
  whenToUse: [
    'Multi-region active-active or disaster-recovery DNS failover on AWS',
    'Routing global users to their nearest regional AWS deployment',
  ],
  connectsWith: ['User App (Client)', 'AWS Global CDN (CloudFront)', 'AWS Load Balancer (ALB)'],
  scalingTip:
    'Use Alias records (zero DNS query fee inside AWS) pointing to CloudFront or ALB instead of external CNAME chains.',
  examples: 'Amazon Route 53, Private Hosted Zones, Traffic Flow',
  column: 0,
  category: 'aws',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('aws_route53'),
    schema: getConfigSchemaForModule('aws_route53'),
  },
}
