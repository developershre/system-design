import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const monitoringDefinition: ModuleDefinition = {
  type: 'monitoring',
  label: 'Health & Logs Monitor',
  role: 'Tracks app speed, errors & sends crash alerts',
  simpleAnalogy: 'Like a hospital heart-rate monitor and car dashboard warning lights watching every server 24/7.',
  purpose:
    'Collects error logs, CPU/RAM usage, response times, and alerts engineers in Slack/PagerDuty before users even notice a problem.',
  howItWorks:
    'Every Server and Database streams logs and trace IDs into dashboards where you can pinpoint exact slow queries or failing endpoints.',
  whenToUse: [
    'Debugging production crashes, memory leaks, and slow database queries',
    'Getting instant Slack/SMS alerts when error rates cross 1%',
  ],
  connectsWith: ['Server', 'Main Database', 'Security Activity Log (Audit)'],
  scalingTip:
    'Add a unique Request ID to every incoming request so you can trace one user’s journey across every server log.',
  examples: 'Grafana, Prometheus, Datadog, Sentry, OpenTelemetry',
  column: 5,
  category: 'core',
  accentClass: 'border-l-slate-500',
  badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  customization: {
    fields: getConfigFieldsForType('monitoring'),
    schema: getConfigSchemaForModule('monitoring'),
  },
}
