import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const searchDefinition: ModuleDefinition = {
  type: 'search',
  label: 'Search Engine',
  role: 'Powers fast search bars, filters & typo fixes',
  simpleAnalogy: 'Like the index at the back of a giant encyclopedia that lets you find any topic in half a second.',
  purpose:
    'Indexes products, articles, and locations so users get instant search suggestions, typo tolerance, and sidebar filters.',
  howItWorks:
    'Data changes in your Main Database are synced into inverted text indexes so complex searches finish in <20ms instead of slow SQL scans.',
  whenToUse: [
    'E-commerce search bars with price/brand filters and typo correction',
    'Searching logs, help docs, profiles, or nearby restaurants on a map',
  ],
  connectsWith: ['Server', 'Main Database', 'Task Queue'],
  scalingTip:
    'Keep your primary Database as the source of truth and sync changes to the Search Engine asynchronously via a Queue or CDC stream.',
  examples: 'Elasticsearch, Typesense, Meilisearch, Algolia',
  column: 3,
  category: 'core',
  accentClass: 'border-l-pink-500',
  badgeClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  customization: {
    fields: getConfigFieldsForType('search'),
    schema: getConfigSchemaForModule('search'),
  },
}
