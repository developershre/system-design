import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const ai_agentDefinition: ModuleDefinition = {
  type: 'ai_agent',
  label: 'AI Assistant (LLM Agent)',
  role: 'Smart AI brain that reads, decides & uses tools',
  simpleAnalogy: 'Like a smart intern who reads your company handbook, checks the database tools you allow, and drafts the answer.',
  purpose:
    'Powered by LLMs (Gemini, Claude, GPT) to summarize tickets, classify text, query company docs (RAG), and invoke approved backend tools.',
  howItWorks:
    'Reads the prompt -> fetches relevant facts from AI Memory DB (Vector) -> optionally calls APIs/tools -> streams a structured answer back.',
  whenToUse: [
    'Support copilots, document Q&A, smart ticket routing, and structured data extraction',
    'Multi-step research workflows inside n8n, LangGraph, or backend Servers',
  ],
  connectsWith: ['AI Memory DB (Vector)', 'Server', 'Visual Automation (n8n)'],
  scalingTip:
    'Stream AI replies back via SSE/WebSocket so users see words right away, and run heavy batch AI jobs in a Background Worker Queue.',
  examples: 'Gemini, Claude, OpenAI, LangGraph, Vercel AI SDK',
  column: 2,
  category: 'automation',
  accentClass: 'border-l-emerald-500',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('ai_agent'),
    schema: getConfigSchemaForModule('ai_agent'),
  },
}
