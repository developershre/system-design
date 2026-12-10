import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const n8nDefinition: ModuleDefinition = {
  type: 'n8n',
  label: 'Visual Automation (n8n)',
  role: 'Drag-and-drop workflow builder for apps & AI',
  simpleAnalogy: 'Like connecting digital Lego blocks: “When a form is submitted -> ask AI to summarize -> save to DB -> message Slack.”',
  purpose:
    'Visual node-based automation engine that connects APIs, databases, webhooks, and AI agents with branching logic and error retries.',
  howItWorks:
    'Listens for a Webhook or Timer trigger, passes JSON step-by-step through visual nodes, calls AI or HTTP APIs, and logs every execution.',
  whenToUse: [
    'Building AI customer support flows, lead enrichment, and ops automations fast',
    'Self-hosting private data workflows you want full control over',
  ],
  connectsWith: ['Instant Trigger (Webhook)', 'AI Assistant (LLM Agent)', 'Main Database'],
  scalingTip:
    'For high webhook volume in self-hosted n8n, enable Queue Mode backed by Redis so multiple workers run flows in parallel.',
  examples: 'n8n Self-Hosted, n8n Cloud, Activepieces',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-rose-500',
  badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  customization: {
    fields: getConfigFieldsForType('n8n'),
    schema: getConfigSchemaForModule('n8n'),
  },
}
