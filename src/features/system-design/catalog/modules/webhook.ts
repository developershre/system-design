import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const webhookDefinition: ModuleDefinition = {
  type: 'webhook',
  label: 'Instant Trigger (Webhook)',
  role: 'URL ping that wakes up your app on events',
  simpleAnalogy: 'Like leaving your phone number with a shop so they text you immediately when your package arrives instead of you calling every hour.',
  purpose:
    'Receives real-time HTTP notifications from apps like Stripe, GitHub, or Shopify the exact moment something happens.',
  howItWorks:
    'External app sends a signed POST JSON payload to your Webhook URL -> your Server verifies the signature and triggers follow-up workflows.',
  whenToUse: [
    'Reacting instantly to “Stripe Payment Succeeded” or “GitHub PR Merged”',
    'Starting n8n automations, Serverless Functions, or customer alerts',
  ],
  connectsWith: ['Payment Processor', 'Visual Automation (n8n)', 'Serverless Function (Lambda)'],
  scalingTip:
    'Reply HTTP 200 immediately after validating & queuing the webhook payload—otherwise external services may timeout and resend duplicates.',
  examples: 'Stripe Webhooks, GitHub Hooks, Shopify Webhooks',
  column: 1,
  category: 'automation',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('webhook'),
    schema: getConfigSchemaForModule('webhook'),
  },
}
