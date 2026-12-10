import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_cloudfrontDefinition: ModuleDefinition = {
  type: 'aws_cloudfront',
  label: 'AWS Global CDN (CloudFront)',
  role: 'Speeds up websites & media worldwide on AWS',
  simpleAnalogy: 'Like Amazon Prime local fulfillment hubs placing your files right next to every city.',
  purpose:
    'Amazon’s global edge CDN that caches S3 images, websites, and API responses close to users while blocking bad traffic via AWS WAF.',
  howItWorks:
    'Intercepts user requests at the nearest AWS Edge location, handles HTTPS encryption, and only calls S3 or your Load Balancer on cache misses.',
  whenToUse: [
    'Hosting fast React apps + user media stored in AWS S3 buckets',
    'Cutting AWS data-transfer costs and speeding up global page loads',
  ],
  connectsWith: ['User App (Client)', 'AWS File Bucket (S3)', 'Load Balancer'],
  scalingTip:
    'Always lock down your S3 bucket with Origin Access Control (OAC) so users can only reach files through CloudFront.',
  examples: 'Amazon CloudFront + AWS WAF + ACM SSL',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-purple-500',
  badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  customization: {
    fields: getConfigFieldsForType('aws_cloudfront'),
    schema: getConfigSchemaForModule('aws_cloudfront'),
  },
}
