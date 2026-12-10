import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const rpa_botDefinition: ModuleDefinition = {
  type: 'rpa_bot',
  label: 'Browser Click Bot (RPA)',
  role: 'Automatically clicks forms, scrapes & exports UIs',
  simpleAnalogy: 'Like a tireless digital assistant opening a browser, typing into legacy forms, downloading PDFs, and clicking Save.',
  purpose:
    'Controls headless web browsers to automate portals, invoice downloads, QA testing, or legacy software that doesn’t offer an API.',
  howItWorks:
    'Launches Chromium workers via Playwright/Puppeteer, logs in cleanly, extracts structured data or generates PDFs, and passes results downstream.',
  whenToUse: [
    'Connecting with government/bank/partner portals that lack REST APIs',
    'Automated end-to-end QA testing or rendering complex dashboards to PDF',
  ],
  connectsWith: ['Task Queue', 'Visual Automation (n8n)', 'File & Media Storage'],
  scalingTip:
    'Run browser bots inside isolated Background Workers with memory caps—headless browsers consume much more RAM than normal API servers.',
  examples: 'Playwright, Puppeteer, Browserbase, UiPath',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-purple-600',
  badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  customization: {
    fields: getConfigFieldsForType('rpa_bot'),
    schema: getConfigSchemaForModule('rpa_bot'),
  },
}
