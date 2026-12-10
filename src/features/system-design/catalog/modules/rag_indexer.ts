import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const rag_indexerDefinition: ModuleDefinition = {
  type: 'rag_indexer',
  label: 'RAG Ingestion Pipeline',
  role: 'Chunks docs, computes embeddings & syncs Vector DB',
  simpleAnalogy: 'Like a smart librarian slicing thick PDFs into indexed cards so AI agents find exact citations instantly.',
  purpose:
    'Asynchronous pipeline parsing PDFs, Notion, Slack, and HTML into overlapping text chunks, generating embeddings, and upserting to Vector DBs.',
  howItWorks:
    'Triggered by file upload or webhook -> extracts clean markdown -> chunks with overlap -> calls embedding model -> upserts vectors + metadata.',
  whenToUse: [
    'Building accurate enterprise search and AI copilots grounded in private company documents',
    'Keeping embeddings synchronized automatically whenever source documents update',
  ],
  connectsWith: ['File & Media Storage', 'AI Memory DB', 'AI Assistant (LLM Agent)'],
  scalingTip:
    'Preserve document permissions (ACLs) inside vector metadata so RAG queries filter unauthorized chunks at search time.',
  examples: 'LlamaIndex Ingestion, Unstructured, LangChain Indexing, Airbyte',
  column: 3,
  category: 'automation',
  accentClass: 'border-l-teal-600',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('rag_indexer'),
    schema: getConfigSchemaForModule('rag_indexer'),
  },
}
