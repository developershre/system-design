import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const feature_flagsDefinition: ModuleDefinition = {
  type: 'feature_flags',
  label: 'Live Feature Switch (Flags)',
  role: 'Turns new features on/off without redeploying',
  simpleAnalogy: 'Like circuit-breaker switches in a house letting you turn on one room’s lights or flip them off instantly if a bulb flickers.',
  purpose:
    'Lets your team ship code hidden behind a live toggle—enable new features for 5% of beta users or turn off a buggy feature in 1 second.',
  howItWorks:
    'Your App or Server checks lightweight cached rules in <1ms to decide which UI, algorithm, or plan tier a specific user sees.',
  whenToUse: [
    'Safe gradual rollouts (internal team -> 5% -> 100%) with instant kill switches',
    'Running A/B experiments and controlling Pro vs. Free tier features',
  ],
  connectsWith: ['User App (Client)', 'Server', 'Auto Build & Deploy (CI/CD)'],
  scalingTip:
    'Clean up old feature flags once a launch hits 100% so your codebase stays easy for beginners and teammates to read.',
  examples: 'LaunchDarkly, PostHog, Statsig, Flagsmith',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-violet-500',
  badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  customization: {
    fields: getConfigFieldsForType('feature_flags'),
    schema: getConfigSchemaForModule('feature_flags'),
  },
}
