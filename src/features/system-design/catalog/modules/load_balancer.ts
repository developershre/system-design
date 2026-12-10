import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const load_balancerDefinition: ModuleDefinition = {
  type: 'load_balancer',
  label: 'Load Balancer',
  role: 'Splits traffic evenly across multiple servers',
  simpleAnalogy: 'Like a restaurant host seating new guests at whichever table or waiter is currently free.',
  purpose:
    'Spreads incoming user requests across a pool of servers and skips any server that crashes or slows down.',
  howItWorks:
    'Pings every Server every few seconds; healthy servers share the traffic evenly while unhealthy ones are automatically bypassed.',
  whenToUse: [
    'When one Server isn’t enough and you want to run 2, 5, or 50 servers together',
    'Zero-downtime deployments where old servers drain while new ones take over',
  ],
  connectsWith: ['Security Shield (WAF)', 'API Gateway', 'Server'],
  scalingTip:
    'Never store user login sessions inside a single Server’s RAM—store them in Fast Memory Cache (Redis) so any server can serve any user.',
  examples: 'AWS ALB / NLB, Nginx, HAProxy, Envoy',
  column: 1,
  category: 'core',
  accentClass: 'border-l-teal-500',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('load_balancer'),
    schema: getConfigSchemaForModule('load_balancer'),
  },
}
