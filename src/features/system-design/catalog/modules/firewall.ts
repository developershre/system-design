import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const firewallDefinition: ModuleDefinition = {
  type: 'firewall',
  label: 'Security Shield (WAF)',
  role: 'Blocks hackers, bots & fake traffic spikes',
  simpleAnalogy: 'Like a security guard checking bags at the door before anyone enters the building.',
  purpose:
    'Inspects incoming web traffic at the edge to stop SQL injection, spam bots, and DDoS floods before they hit your servers.',
  howItWorks:
    'Filters every HTTP request using security rules and rate limits—bad traffic is dropped immediately while real users pass straight through.',
  whenToUse: [
    'Protecting login, signup, and checkout pages from bots and attackers',
    'Stopping sudden fake traffic floods (DDoS) from crashing your app',
  ],
  connectsWith: ['Domain Lookup (DNS)', 'Fast Content Network (CDN)', 'Load Balancer'],
  scalingTip:
    'Put your Security Shield in front of the Load Balancer or CDN so attacks never reach your paid compute servers.',
  examples: 'Cloudflare WAF, AWS WAF + Shield, Imperva',
  column: 1,
  category: 'core',
  accentClass: 'border-l-red-500',
  badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  customization: {
    fields: getConfigFieldsForType('firewall'),
    schema: getConfigSchemaForModule('firewall'),
  },
}
