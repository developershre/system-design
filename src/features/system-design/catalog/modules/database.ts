import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const databaseDefinition: ModuleDefinition = {
  type: 'database',
  label: 'Main Database',
  role: 'Saves permanent app data like users & orders',
  simpleAnalogy: 'Like the master filing cabinet where every customer account and receipt is safely stored forever.',
  purpose:
    'Your permanent source of truth that stores structured app data reliably on disk even if servers restart or crash.',
  howItWorks:
    'Writes changes safely to disk using transactions and replicates copies to backup/read nodes so data isn’t lost if one machine dies.',
  whenToUse: [
    'General-purpose persistent storage for users, posts, settings, and orders',
    'Starting out cleanly before specializing into SQL, NoSQL, or Analytics DBs',
  ],
  connectsWith: ['Server', 'Fast Memory Cache', 'Search Engine'],
  scalingTip:
    'Use connection pooling, add indexes on commonly searched columns, and offload heavy reads to a Fast Memory Cache or Read Replica.',
  examples: 'PostgreSQL, MySQL, MongoDB, CockroachDB',
  column: 4,
  category: 'core',
  accentClass: 'border-l-emerald-500',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('database'),
    schema: getConfigSchemaForModule('database'),
  },
}
