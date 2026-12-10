import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const mongodb_nosqlDefinition: ModuleDefinition = {
  type: 'mongodb_nosql',
  label: 'Document Database (NoSQL)',
  role: 'Flexible JSON storage easy to change fast',
  simpleAnalogy: 'Like digital manila folders where each folder holds whatever notes, lists, or attributes that item needs.',
  purpose:
    'Stores rich JSON documents without rigid table columns, making it easy to evolve product attributes or scale across many shards.',
  howItWorks:
    'Saves entire nested objects (like a product + variants + reviews) together in one document so reads don’t need multi-table joins.',
  whenToUse: [
    'Product catalogs with varying specs (shoes vs. laptops), CMS pages, and user profiles',
    'Fast-moving apps handling millions of flexible records across shards',
  ],
  connectsWith: ['Server', 'Fast Memory Cache', 'Search Engine'],
  scalingTip:
    'Embed data that is always read together, but split unbounded arrays (like millions of comments) into their own collection.',
  examples: 'MongoDB Atlas, Google Firestore, Couchbase, AWS DocumentDB',
  column: 4,
  category: 'core',
  accentClass: 'border-l-green-600',
  badgeClass: 'bg-green-500/10 text-green-700 dark:text-green-300',
  customization: {
    fields: getConfigFieldsForType('mongodb_nosql'),
    schema: getConfigSchemaForModule('mongodb_nosql'),
  },
}
