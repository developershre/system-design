import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const serviceDefinition: ModuleDefinition = {
  type: 'service',
  label: 'Server',
  role: 'Runs core app logic (orders, chat, bookings)',
  simpleAnalogy: 'Like a restaurant kitchen where chefs read incoming orders, fetch ingredients, and prepare the final meal.',
  purpose:
    'The brain of your backend: checks rules, reads/writes databases, charges payments, and builds the answers sent back to the user.',
  howItWorks:
    'Listens for API requests (GET/POST), runs your business code (e.g., check stock, save booking), and talks to caches, queues, and databases.',
  whenToUse: [
    'Running your core backend APIs (Node.js, Python, Go, Java)',
    'Separating big domains like Payments, Users, or Feeds into dedicated Servers',
  ],
  connectsWith: ['Load Balancer', 'Fast Memory Cache', 'Main Database', 'Task Queue'],
  scalingTip:
    'Keep your Server stateless so you can instantly launch extra Server copies behind a Load Balancer whenever traffic spikes.',
  examples: 'Node.js / Express, FastAPI, Go, Spring Boot',
  column: 2,
  category: 'core',
  accentClass: 'border-l-violet-500',
  badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  customization: {
    fields: getConfigFieldsForType('service'),
    schema: getConfigSchemaForModule('service'),
  },
}
