import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cronDefinition: ModuleDefinition = {
  type: 'cron',
  label: 'Timer Schedule (Cron Job)',
  role: 'Runs tasks on a clock (hourly, daily, nightly)',
  simpleAnalogy: 'Like setting an alarm clock at 2:00 AM every night to automatically lock up and sweep the floors.',
  purpose:
    'Triggers recurring jobs on an exact time schedule—sending morning digests, expiring trials, billing renewals, or cleaning old temp files.',
  howItWorks:
    'A reliable scheduler watches the clock and drops jobs onto a Queue or calls a Server/n8n endpoint when the schedule fires.',
  whenToUse: [
    'Nightly subscription billing, daily summary emails, and stale-data cleanup',
    'Periodic syncing with external partner APIs that lack Webhooks',
  ],
  connectsWith: ['Task Queue', 'Visual Automation (n8n)', 'Background Job Worker'],
  scalingTip:
    'Keep your Cron trigger lightweight: have it drop work items into a Task Queue rather than doing heavy work inside one single timer process.',
  examples: 'AWS EventBridge Scheduler, Kubernetes CronJob, Inngest Cron',
  column: 3,
  category: 'automation',
  accentClass: 'border-l-amber-500',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('cron'),
    schema: getConfigSchemaForModule('cron'),
  },
}
