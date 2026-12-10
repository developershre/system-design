import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const vector_dbDefinition: ModuleDefinition = {
  type: 'vector_db',
  label: 'AI Memory DB (Vector)',
  role: 'Stores AI meanings for smart search & chat',
  simpleAnalogy: 'Like organizing a library by idea similarity instead of alphabetical title so related concepts sit side by side.',
  purpose:
    'Stores numerical AI embeddings of text and images so AI Assistants can look up exact relevant facts from your docs (RAG) before answering.',
  howItWorks:
    'Converts documents into number lists (vectors), builds fast HNSW indexes, and finds the top 5 closest matches to a user’s question.',
  whenToUse: [
    'AI chatbots answering questions from your PDFs, help center, or codebase (RAG)',
    '“Find visually similar shoes” or semantic recommendation feeds',
  ],
  connectsWith: ['AI Assistant (LLM Agent)', 'Data Pipeline (Airflow ETL)', 'File & Media Storage'],
  scalingTip:
    'Combine vector similarity search with metadata filters (like tenant_id or date) so users only search documents they own.',
  examples: 'Pinecone, Qdrant, Weaviate, pgvector, Chroma',
  column: 4,
  category: 'core',
  accentClass: 'border-l-purple-500',
  badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  customization: {
    fields: getConfigFieldsForType('vector_db'),
    schema: getConfigSchemaForModule('vector_db'),
  },
}
