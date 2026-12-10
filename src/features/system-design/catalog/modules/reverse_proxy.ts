import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const reverse_proxyDefinition: ModuleDefinition = {
  type: 'reverse_proxy',
  label: 'Traffic Gatekeeper (Proxy)',
  role: 'Handles HTTPS locks & forwards safe requests',
  simpleAnalogy: 'Like a building receptionist who checks your ID and points you to the right office.',
  purpose:
    'Sits in front of internal servers to handle HTTPS/SSL encryption, compress responses, and forward requests to the right backend port.',
  howItWorks:
    'Terminates encrypted HTTPS traffic once at the front door so your internal servers don’t waste CPU repeating encryption work.',
  whenToUse: [
    'Hosting multiple backend apps or static sites behind one domain name',
    'Managing SSL certificates, gzip compression, and security headers in one place',
  ],
  connectsWith: ['User App (Client)', 'Server', 'File & Media Storage'],
  scalingTip:
    'Keep your Reverse Proxy stateless and enable HTTP/2 + compression to speed up mobile loads.',
  examples: 'Nginx, Caddy, Traefik, Envoy',
  column: 1,
  category: 'core',
  accentClass: 'border-l-emerald-500',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('reverse_proxy'),
    schema: getConfigSchemaForModule('reverse_proxy'),
  },
}
