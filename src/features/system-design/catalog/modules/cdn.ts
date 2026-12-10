import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cdnDefinition: ModuleDefinition = {
  type: 'cdn',
  label: 'Fast Content Network (CDN)',
  role: 'Delivers images & videos from nearby edge servers',
  simpleAnalogy: 'Like keeping local copies of popular books in neighborhood libraries instead of flying them from one warehouse.',
  purpose:
    'Stores copies of images, videos, CSS, and web pages across hundreds of cities worldwide so users download them from a server nearby.',
  howItWorks:
    'When a user requests a photo or JS bundle, the nearest edge node serves the cached copy instantly instead of bothering your main server.',
  whenToUse: [
    'Serving images, videos, React bundles, and public pages quickly worldwide',
    'Cutting origin server bandwidth bills and protecting against traffic spikes',
  ],
  connectsWith: ['User App (Client)', 'File & Media Storage', 'Load Balancer'],
  scalingTip:
    'Set long cache headers with versioned file names (like app.v2.js) so updates appear cleanly without stale caches.',
  examples: 'Cloudflare, Fastly, AWS CloudFront, Vercel Edge',
  column: 1,
  category: 'core',
  accentClass: 'border-l-cyan-500',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('cdn'),
    schema: getConfigSchemaForModule('cdn'),
  },
}
