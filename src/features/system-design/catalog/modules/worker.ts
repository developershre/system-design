import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const workerDefinition: ModuleDefinition = {
  type: 'worker',
  label: 'Background Job Worker',
  role: 'Handles slow tasks without blocking users',
  simpleAnalogy: 'Like a photo lab developing film in the back room while the cashier helps the next customer.',
  purpose:
    'Picks up heavy jobs from a Queue (sending emails, resizing videos, creating PDFs) so your main Server stays fast for live users.',
  howItWorks:
    'Polls a Task Queue continuously, runs the heavy job safely with automatic retries on error, and saves results to Database or Storage.',
  whenToUse: [
    'Video encoding, thumbnail resizing, invoice PDFs, and bulk emails',
    'Any task taking longer than ~300ms that the user doesn’t need immediately',
  ],
  connectsWith: ['Task Queue', 'Main Database', 'File & Media Storage'],
  scalingTip:
    'Scale Worker count automatically based on Queue backlog length—spin up more workers during rush hours and scale down at night.',
  examples: 'BullMQ Workers, Celery, Sidekiq, Temporal Workers',
  column: 2,
  category: 'core',
  accentClass: 'border-l-amber-600',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('worker'),
    schema: getConfigSchemaForModule('worker'),
  },
}
