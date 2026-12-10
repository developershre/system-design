import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const temporal_workflowDefinition: ModuleDefinition = {
  type: 'temporal_workflow',
  label: 'Long-Running Flow (Temporal)',
  role: 'Keeps multi-step processes safe over days',
  simpleAnalogy: 'Like a video game auto-save after every room—if the power goes out mid-quest, it picks up cleanly without restarting.',
  purpose:
    'Durable code workflow engine for multi-step processes (onboarding, order sagas, refunds, trial timers) that can wait days or recover from crashes.',
  howItWorks:
    'Saves every step’s result in durable history; if a server crashes halfway through charging and shipping, Temporal resumes or undoes cleanly.',
  whenToUse: [
    'Payment/booking sagas where failed steps must automatically refund previous ones',
    'Waiting 7 days to send a trial-ending email or waiting for human approval',
  ],
  connectsWith: ['Server', 'Payment Processor', 'Background Job Worker'],
  scalingTip:
    'Ensure workflow activities are idempotent (safe to retry) so automatic crash recovery never double-charges a customer.',
  examples: 'Temporal, Inngest, AWS Step Functions, Trigger.dev',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-indigo-600',
  badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  customization: {
    fields: getConfigFieldsForType('temporal_workflow'),
    schema: getConfigSchemaForModule('temporal_workflow'),
  },
}
