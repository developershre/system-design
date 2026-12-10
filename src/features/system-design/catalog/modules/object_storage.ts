import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const object_storageDefinition: ModuleDefinition = {
  type: 'object_storage',
  label: 'File & Media Storage',
  role: 'Saves user photos, videos, PDFs & backups',
  simpleAnalogy: 'Like an unlimited cloud hard drive built specifically for files rather than database text rows.',
  purpose:
    'Cheap, ultra-durable storage for unstructured files—profile avatars, 4K videos, PDFs, exports, and database backups.',
  howItWorks:
    'Your Server hands the User App a temporary upload link (presigned URL) so huge files go straight to storage without clogging your Server.',
  whenToUse: [
    'User image/video uploads, downloadable reports, and AI training PDFs',
    'Automated daily database backups and static website hosting',
  ],
  connectsWith: ['User App (Client)', 'Fast Content Network (CDN)', 'Background Job Worker'],
  scalingTip:
    'Always serve public images/videos from File Storage through a CDN and use direct presigned uploads for large files.',
  examples: 'Cloudflare R2, MinIO, Google Cloud Storage, AWS S3',
  column: 4,
  category: 'core',
  accentClass: 'border-l-lime-600',
  badgeClass: 'bg-lime-500/10 text-lime-700 dark:text-lime-300',
  customization: {
    fields: getConfigFieldsForType('object_storage'),
    schema: getConfigSchemaForModule('object_storage'),
  },
}
