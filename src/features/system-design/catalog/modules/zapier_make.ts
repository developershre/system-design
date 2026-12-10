import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const zapier_makeDefinition: ModuleDefinition = {
  type: 'zapier_make',
  label: 'No-Code Connector (Zapier/Make)',
  role: 'Links Slack, Sheets, CRM & email without code',
  simpleAnalogy: 'Like a universal power adapter connecting thousands of popular office apps together in minutes.',
  purpose:
    'Cloud no-code automation platform bridging 5,000+ SaaS tools (HubSpot, Google Sheets, Gmail, Notion, Slack) with zero programming.',
  howItWorks:
    'Watches for an event in App A (“New Typeform Lead”) and automatically creates or updates records in App B and App C.',
  whenToUse: [
    'Marketing, sales, and operations teams automating SaaS busywork without engineers',
    'Quick MVPs validating workflows before building custom backend code',
  ],
  connectsWith: ['Instant Trigger (Webhook)', 'Alerts (Email / Push / SMS)', 'Server'],
  scalingTip:
    'If a workflow grows to millions of runs per month, migrate hot steps to a Task Queue + Server or Webhook worker to save task fees.',
  examples: 'Zapier, Make.com, Pipedream, Workato',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-orange-500',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('zapier_make'),
    schema: getConfigSchemaForModule('zapier_make'),
  },
}
