import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const dnsDefinition: ModuleDefinition = {
  type: 'dns',
  label: 'Domain Lookup (DNS)',
  role: 'Turns website names into server IP addresses',
  simpleAnalogy: 'Like your phone’s contacts list that looks up a friend’s number from their name.',
  purpose:
    'Translates human-friendly names like myapp.com into the exact server IP address, picking the closest healthy region.',
  howItWorks:
    'When someone opens your site, DNS replies in milliseconds with the nearest server IP and automatically switches to a backup region if one goes down.',
  whenToUse: [
    'Routing global users to the fastest nearby data center',
    'Automatic failover if your primary cloud region has an outage',
  ],
  connectsWith: ['User App (Client)', 'Security Shield (WAF)', 'Load Balancer'],
  scalingTip:
    'Use GeoDNS routing and short health-check intervals so traffic shifts away from dead regions automatically.',
  examples: 'AWS Route 53, Cloudflare DNS, Google Cloud DNS',
  column: 0,
  category: 'core',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('dns'),
    schema: getConfigSchemaForModule('dns'),
  },
}
