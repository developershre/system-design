import { autoLayoutNodes } from '@/lib/layout'
import { normalizeModuleType } from '@/lib/modules'
import type {
  DesignDetailLevel,
  DesignEdge,
  DesignNode,
  GenerationResponse,
  ModuleType,
} from '@/types/design'

export interface ParsedDesign {
  summary: string
  flow: string[]
  nodes: DesignNode[]
  edges: DesignEdge[]
  provider?: string
  model?: string
  detailLevel: DesignDetailLevel
}

export interface StarterPromptIdea {
  id: string
  title: string
  prompt: string
}

export const STARTER_PROMPTS: StarterPromptIdea[] = [
  {
    id: 'news-feed',
    title: 'Social News Feed',
    prompt:
      'A social media news feed where users post text and photos, follow creators, receive ranked home timelines in real time, search posts, and get push notifications.',
  },
  {
    id: 'aws-k8s',
    title: 'AWS + Kubernetes',
    prompt:
      'A scalable AWS cloud platform using CloudFront, API Gateway, AWS Lambda functions, Kubernetes EKS clusters running Docker containers, SQS/SNS queues, RDS, DynamoDB, and S3 buckets inside a VPC.',
  },
  {
    id: 'n8n-ai',
    title: 'n8n AI Automation',
    prompt:
      'An n8n workflow automation platform triggered by webhooks and cron schedules that invokes an AI LLM agent, enriches customer records in a database, stores files in S3, and sends Slack/email notifications.',
  },
  {
    id: 'ecommerce',
    title: 'Multi-vendor Storefront',
    prompt:
      'A high-traffic e-commerce marketplace with storefront search, cart & checkout, Stripe/UPI payments, inventory reservations, async order fulfillment webhooks, and seller analytics.',
  },
  {
    id: 'rag-saas',
    title: 'Enterprise RAG Copilot',
    prompt:
      'An AI document copilot where teams upload PDFs, trigger ingestion pipelines, index embeddings for hybrid search, stream LLM answers with citations, and audit usage metrics.',
  },
]

const MIN_DESCRIPTION_LENGTH = 12

export function validateDescription(description: string): string | null {
  const trimmed = typeof description === 'string' ? description.trim() : ''
  if (!trimmed) {
    return 'Please describe the system you want to design.'
  }
  if (trimmed.length < MIN_DESCRIPTION_LENGTH) {
    return `Please add a bit more detail (at least ${MIN_DESCRIPTION_LENGTH} characters) so we can generate the architecture.`
  }
  return null
}

interface ServerGeneratePayload extends GenerationResponse {
  provider?: string
  model?: string
  error?: string
}

export function hydrateGenerationResponse(
  raw: ServerGeneratePayload,
  detailLevel: DesignDetailLevel,
): ParsedDesign {
  const seenIds = new Set<string>()
  const nodes: DesignNode[] = []

  for (const comp of raw.components ?? []) {
    if (!comp || typeof comp.id !== 'string' || typeof comp.name !== 'string') continue
    const id = comp.id.trim()
    const name = comp.name.trim()
    if (!id || !name || seenIds.has(id)) continue

    seenIds.add(id)
    nodes.push({
      id,
      type: normalizeModuleType(comp.type),
      name,
      desc: typeof comp.desc === 'string' ? comp.desc.trim() : '',
      x: 0,
      y: 0,
    })
  }

  if (nodes.length < 2) {
    throw new Error('The AI service returned fewer than 2 valid components. Please try again.')
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const seenEdges = new Set<string>()
  const edges: DesignEdge[] = []

  for (const link of raw.links ?? []) {
    if (!link || typeof link.from !== 'string' || typeof link.to !== 'string') continue
    const from = link.from.trim()
    const to = link.to.trim()
    if (!from || !to || from === to) continue
    if (!nodeById.has(from) || !nodeById.has(to)) continue

    const pairKey = `${from}->${to}`
    if (seenEdges.has(pairKey)) continue
    seenEdges.add(pairKey)

    edges.push({
      id: `edge_${from}_${to}`,
      from,
      to,
      label: typeof link.label === 'string' ? link.label.trim() : '',
    })
  }

  const flow = Array.isArray(raw.flow)
    ? raw.flow.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
    : []

  return {
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim()
        : 'AI-generated system architecture.',
    flow,
    nodes: autoLayoutNodes(nodes, edges),
    edges,
    provider: typeof raw.provider === 'string' ? raw.provider : undefined,
    model: typeof raw.model === 'string' ? raw.model : undefined,
    detailLevel,
  }
}

export async function generateDesign(
  description: string,
  detailLevel: DesignDetailLevel,
): Promise<ParsedDesign> {
  const normalizedDescription = typeof description === 'string' ? description : ''
  const validationError = validateDescription(normalizedDescription)
  if (validationError) {
    throw new Error(validationError)
  }

  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      description: normalizedDescription.trim(),
      detailLevel,
    }),
  })

  const payload = (await res.json().catch(() => null)) as ServerGeneratePayload | null

  if (!res.ok) {
    throw new Error(
      payload?.error || `Could not generate architecture (${res.status}). Please try again.`,
    )
  }

  if (!payload) {
    throw new Error('Empty response from architecture service. Please try again.')
  }

  return hydrateGenerationResponse(payload, detailLevel)
}

export function createNodeId(type: ModuleType): string {
  return `${type}_${Math.random().toString(36).slice(2, 8)}`
}

export function exportToMermaid(nodes: DesignNode[], edges: DesignEdge[]): string {
  const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_]/g, '_')
  const safeLabel = (text: string) => text.replace(/"/g, "'")

  const lines = ['flowchart LR']
  for (const node of nodes) {
    lines.push(`  ${safeId(node.id)}["${safeLabel(node.name)}"]`)
  }
  for (const edge of edges) {
    const labelPart = edge.label ? `|"${safeLabel(edge.label)}"|` : ''
    lines.push(`  ${safeId(edge.from)} -->${labelPart} ${safeId(edge.to)}`)
  }
  return lines.join('\n')
}
