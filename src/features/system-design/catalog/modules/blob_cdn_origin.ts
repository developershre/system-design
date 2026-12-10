import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const blob_cdn_originDefinition: ModuleDefinition = {
  type: 'blob_cdn_origin',
  label: 'Media Transcoder (FFmpeg)',
  role: 'Async video, audio & image optimization workers',
  simpleAnalogy: 'Like a specialized studio turning raw 4K camera uploads into smooth adaptive streaming chunks.',
  purpose:
    'Processes heavy image resizing, PDF rendering, and multi-bitrate HLS/DASH video transcoding asynchronously off Object Storage.',
  howItWorks:
    'Triggered by S3/Queue events -> downloads raw media -> transcodes chunks/thumbnails on spot GPU/CPU nodes -> writes back to S3 + CDN.',
  whenToUse: [
    'Video platforms, social feeds, podcast hosts, and document preview pipelines',
    'Offloading CPU/GPU-heavy media processing completely away from API servers',
  ],
  connectsWith: ['Message Queue', 'File & Media Storage', 'CDN / Edge Network'],
  scalingTip:
    'Split large videos into independent 10-second GOP segments and transcode segments in parallel across Spot workers.',
  examples: 'FFmpeg Workers, AWS MediaConvert, Mux, Cloudflare Stream',
  column: 3,
  category: 'core',
  accentClass: 'border-l-purple-600',
  badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  customization: {
    fields: getConfigFieldsForType('blob_cdn_origin'),
    schema: getConfigSchemaForModule('blob_cdn_origin'),
  },
}
