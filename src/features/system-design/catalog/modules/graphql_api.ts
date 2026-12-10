import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const graphql_apiDefinition: ModuleDefinition = {
  type: 'graphql_api',
  label: 'Smart Data API (GraphQL)',
  role: 'Lets apps ask for exact fields in one call',
  simpleAnalogy: 'Like a custom buffet plate where you take only the exact items you want instead of ordering 5 separate dishes.',
  purpose:
    'Combines data from multiple backend Servers into one flexible endpoint so web and mobile apps fetch everything they need in a single request.',
  howItWorks:
    'Reads a typed query from the app, fetches user profile + recent orders + notifications in parallel, and merges only requested fields.',
  whenToUse: [
    'Mobile apps on slow networks that want one round trip instead of 6 REST calls',
    'Unified Backend-for-Frontend (BFF) stitching several internal Servers',
  ],
  connectsWith: ['User App (Client)', 'Server', 'Fast Memory Cache'],
  scalingTip:
    'Add query depth/complexity limits and DataLoader batching so nested queries cannot overload your database.',
  examples: 'Apollo GraphQL, Hasura, GraphQL Yoga, tRPC',
  column: 2,
  category: 'core',
  accentClass: 'border-l-pink-600',
  badgeClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  customization: {
    fields: getConfigFieldsForType('graphql_api'),
    schema: getConfigSchemaForModule('graphql_api'),
  },
}
