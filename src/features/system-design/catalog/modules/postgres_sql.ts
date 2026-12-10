import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const postgres_sqlDefinition: ModuleDefinition = {
  type: 'postgres_sql',
  label: 'Table Database (SQL)',
  role: 'Strict tables & rules great for money & bookings',
  simpleAnalogy: 'Like a strict spreadsheet ledger where every row must follow exact column rules and math balances cleanly.',
  purpose:
    'Relational database with strict schemas, joins, and ACID guarantees—two people can never accidentally book the same seat or spend the same dollar twice.',
  howItWorks:
    'Stores linked tables (Users, Orders, Payments) with foreign keys and locks critical rows briefly during money or inventory updates.',
  whenToUse: [
    'Banking ledgers, seat/hotel bookings, e-commerce carts, and user accounts',
    'Whenever accuracy and strong relationships between tables matter most',
  ],
  connectsWith: ['Server', 'Fast Memory Cache', 'Analytics Warehouse'],
  scalingTip:
    'Scale reads first with Read Replicas and Redis caching; add pgvector if you also need lightweight AI search alongside SQL.',
  examples: 'PostgreSQL, MySQL, Supabase, Neon, CockroachDB',
  column: 4,
  category: 'core',
  accentClass: 'border-l-sky-600',
  badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  customization: {
    fields: getConfigFieldsForType('postgres_sql'),
    schema: getConfigSchemaForModule('postgres_sql'),
  },
}
