import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const graph_dbDefinition: ModuleDefinition = {
  type: 'graph_db',
  label: 'Relationship DB (Graph)',
  role: 'Maps social friends, followers & fraud rings',
  simpleAnalogy: 'Like a detective’s string-and-pin board showing who knows whom and which accounts share the same device.',
  purpose:
    'Stores people/things as dots and relationships as direct links so exploring “friends-of-friends” takes milliseconds.',
  howItWorks:
    'Follows direct pointer links in memory instead of scanning huge SQL join tables, keeping deep 3–5 hop queries super fast.',
  whenToUse: [
    'Social networks (“People you may know”), fraud detection rings, and supply chains',
    'Knowledge graphs and complex permission trees (Org -> Folder -> Doc)',
  ],
  connectsWith: ['Server', 'AI Assistant (LLM Agent)', 'Main Database'],
  scalingTip:
    'Use a Graph DB only for heavy multi-hop relationship queries; keep user profiles and binary files in your main DB or Object Storage.',
  examples: 'Neo4j, Amazon Neptune, Memgraph, Dgraph',
  column: 4,
  category: 'core',
  accentClass: 'border-l-indigo-500',
  badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  customization: {
    fields: getConfigFieldsForType('graph_db'),
    schema: getConfigSchemaForModule('graph_db'),
  },
}
