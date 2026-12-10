import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const cacheDefinition: ModuleDefinition = {
  type: 'cache',
  label: 'Fast Memory Cache',
  role: 'Stores popular data in RAM for instant speed',
  simpleAnalogy: 'Like keeping your most-used ingredients on the kitchen counter instead of walking to the basement freezer every time.',
  purpose:
    'Keeps frequently read data, user sessions, and counters in super-fast computer RAM (under 1ms) so the main database isn’t overwhelmed.',
  howItWorks:
    'Your Server checks the Cache first (Cache Hit = instant reply). If missing (Cache Miss), it fetches from the Database and saves a copy in Cache.',
  whenToUse: [
    'Popular product pages, home feeds, leaderboards, and user sessions',
    'Rate-limit counters and protecting SQL databases from heavy read spikes',
  ],
  connectsWith: ['Server', 'Main Database', 'Table Database (SQL)'],
  scalingTip:
    'Always set an expiration time (TTL) and have a fallback to the Database if Cache restarts—never treat Cache as your only storage.',
  examples: 'Redis, Valkey, Memcached, Upstash',
  column: 3,
  category: 'core',
  accentClass: 'border-l-yellow-500',
  badgeClass: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
  customization: {
    fields: getConfigFieldsForType('cache'),
    schema: getConfigSchemaForModule('cache'),
  },
}
