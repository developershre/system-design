import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const clientDefinition: ModuleDefinition = {
  type: 'client',
  label: 'User App (Client)',
  role: 'Web browser or mobile app users open',
  simpleAnalogy: 'Like the storefront window and ordering screen a customer touches first.',
  purpose:
    'The screen where real users sign in, tap buttons, view pages, and send requests to your backend.',
  howItWorks:
    'Runs on the user’s phone or browser, shows the UI, saves login tokens locally, and talks to your servers over HTTPS or WebSockets.',
  whenToUse: [
    'Every app starts with a Web app, iOS/Android app, or desktop client',
    'Sends API requests, uploads photos/videos, and renders live updates',
  ],
  connectsWith: ['Domain Lookup (DNS)', 'Fast Content Network (CDN)', 'API Gateway'],
  scalingTip:
    'Cache static assets on a CDN and avoid making dozens of small API calls on page load.',
  examples: 'React Web App, Next.js, iOS / Android, Flutter',
  column: 0,
  category: 'core',
  accentClass: 'border-l-sky-500',
  badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  customization: {
    fields: getConfigFieldsForType('client'),
    schema: getConfigSchemaForModule('client'),
  },
}
