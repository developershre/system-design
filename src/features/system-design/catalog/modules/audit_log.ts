import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const audit_logDefinition: ModuleDefinition = {
  type: 'audit_log',
  label: 'Security Activity Log (Audit)',
  role: 'Uneditable record of who did what & when',
  simpleAnalogy: 'Like a bank’s tamper-proof security camera tape showing every time someone opened the safe.',
  purpose:
    'Records an unchangeable history of sensitive actions—admin logins, permission edits, refunds, and data exports—for security & compliance.',
  howItWorks:
    'Appends signed JSON records into write-only storage and SIEM tools so even a hacked server cannot erase what happened.',
  whenToUse: [
    'Tracking “who deleted this customer?” or “who changed billing permissions?”',
    'Passing enterprise SOC2, HIPAA, or PCI security audits',
  ],
  connectsWith: ['Login & Auth', 'Server', 'Health & Logs Monitor'],
  scalingTip:
    'Stream audit events to separate write-once storage (S3 Object Lock or CloudTrail) so attackers cannot delete their tracks.',
  examples: 'AWS CloudTrail, Datadog SIEM, Splunk, Grafana Loki',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-slate-600',
  badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  customization: {
    fields: getConfigFieldsForType('audit_log'),
    schema: getConfigSchemaForModule('audit_log'),
  },
}
