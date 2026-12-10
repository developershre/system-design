import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cicdDefinition: ModuleDefinition = {
  type: 'cicd',
  label: 'Auto Build & Deploy (CI/CD)',
  role: 'Tests code & launches updates automatically',
  simpleAnalogy: 'Like an automated factory assembly line that inspects every part and ships only error-free products.',
  purpose:
    'Automatically runs tests, security checks, and builds whenever you push code to Git, then deploys safely to staging or production.',
  howItWorks:
    'GitHub push -> runs unit tests & linters -> builds Docker container -> deploys progressively to Kubernetes, EC2, or Lambda.',
  whenToUse: [
    'Catching bugs on Pull Requests before they ever reach users',
    'Shipping updates confidently dozens of times a day without manual SSH',
  ],
  connectsWith: ['App Box (Docker Container)', 'Container Manager (Kubernetes)', 'Live Feature Switch (Flags)'],
  scalingTip:
    'Cache dependencies in CI and run fast lint/unit tests first so broken commits fail in under 60 seconds.',
  examples: 'GitHub Actions, GitLab CI, CircleCI, AWS CodePipeline',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-teal-600',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('cicd'),
    schema: getConfigSchemaForModule('cicd'),
  },
}
