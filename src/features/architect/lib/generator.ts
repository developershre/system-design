import { autoLayoutNodes } from '@/features/canvas/lib/layout'
import { DETAIL_LEVEL_META, GROUP_COLOR_META, normalizeModuleType } from '@/features/catalog/lib/modules'
import type {
  BackpressurePolicy,
  CacheEvictionPolicy,
  CacheWriteStrategy,
  ComponentRuntimeConfig,
  ConsistencyMode,
  DeliveryMode,
  DesignDetailLevel,
  DesignEdge,
  DesignGroup,
  DesignNode,
  ExecutionMode,
  GenerationResponse,
  GroupColorId,
  IndexingStrategy,
  ModuleType,
  QueueBacking,
  ReplicationMode,
  RoutingAlgorithm,
  ShardKeyStrategy,
  TlsTerminationMode,
} from '@/types/design'

export interface ParsedDesign {
  summary: string
  clientOutput?: string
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

export function synthesizeLocalArchitecture(
  description: string,
  detailLevel: DesignDetailLevel,
): ServerGeneratePayload {
  const q = description.toLowerCase()
  const isAws = /\b(aws|ec2|lambda|s3|rds|dynamodb|sqs|sns|cloudfront|vpc)\b/.test(q)
  const isK8s = /\b(kubernetes|k8s|docker|eks|container|pod)\b/.test(q)
  const isAutomation = /\b(n8n|zapier|make|workflow|automation|webhook|cron|rpa|etl|airflow|temporal)\b/.test(q)
  const isAi = /\b(ai|llm|rag|agent|vector|embedding|copilot|chatbot|gemini|gpt|claude|openrouter)\b/.test(q)
  const isCommerce = /\b(shop|store|ecommerce|e-commerce|checkout|cart|payment|stripe|upi|marketplace|order)\b/.test(q)
  const isRealtime = /\b(chat|websocket|realtime|real-time|live|collab|multiplayer|feed)\b/.test(q)
  const isAnalytics = /\b(analytics|warehouse|metrics|telemetry|iot|timeseries|bi)\b/.test(q)

  const components: Array<{ id: string; name: string; type: ModuleType; desc: string }> = []
  const links: Array<{ from: string; to: string; label: string }> = []
  const addNode = (id: string, name: string, type: ModuleType, desc: string) => {
    if (!components.some((c) => c.id === id)) components.push({ id, name, type, desc })
  }
  const addLink = (from: string, to: string, label: string) => {
    if (
      from !== to &&
      components.some((c) => c.id === from) &&
      components.some((c) => c.id === to) &&
      !links.some((l) => l.from === from && l.to === to)
    ) {
      links.push({ from, to, label })
    }
  }

  // Layer 0: Entry / Trigger
  addNode('client', 'User App', 'client', 'Web and mobile user interface')

  let entryTargetId = 'api_gw'
  if (detailLevel === 'high') {
    addNode('cdn', isAws ? 'CloudFront Edge' : 'Edge CDN', isAws ? 'aws_cloudfront' : 'cdn', 'Caches static assets globally')
    addLink('client', 'cdn', 'HTTPS')
  }

  if (detailLevel !== 'low') {
    addNode('api_gw', 'API Gateway', 'api_gateway', 'Routes calls & enforces rate limits')
    addLink(detailLevel === 'high' ? 'cdn' : 'client', 'api_gw', 'HTTPS')
    addNode('auth', 'Login & Auth', 'auth', 'Verifies logins & JWT tokens')
    addLink('api_gw', 'auth', 'Verify JWT')
  } else {
    entryTargetId = 'server_main'
  }

  // Layer 2: Primary Compute / Automation
  if (isAutomation) {
    addNode('webhook', 'Event Webhook', 'webhook', 'Receives external HTTP callbacks')
    addNode('n8n_flow', 'Workflow Engine', 'n8n', 'Runs multi-step automation flows')
    addLink('client', 'webhook', 'Trigger')
    if (detailLevel !== 'low') addLink('api_gw', 'n8n_flow', 'REST')
    addLink('webhook', 'n8n_flow', 'Payload')
    if (isAi) {
      addNode('ai_brain', 'AI Assistant', 'ai_agent', 'Reasons over context & calls tools')
      addLink('n8n_flow', 'ai_brain', 'Prompt')
    }
  } else if (isAws && isK8s) {
    addNode('lb', 'Load Balancer', 'load_balancer', 'Distributes traffic across pods')
    if (detailLevel !== 'low') addLink('api_gw', 'lb', 'Forward')
    else addLink('client', 'lb', 'HTTPS')
    addNode('k8s', 'Kubernetes Cluster', 'kubernetes', 'Scales Docker app containers')
    addLink('lb', 'k8s', 'HTTP')
    addNode('lambda_fn', 'Serverless Worker', 'aws_lambda', 'Handles event-driven tasks')
    addLink('k8s', 'lambda_fn', 'Event')
  } else if (isAws) {
    addNode('server_main', 'App Compute', 'aws_ec2', 'Auto-scaled cloud backend servers')
    addLink(entryTargetId === 'server_main' ? 'client' : entryTargetId, 'server_main', 'HTTPS')
  } else {
    addNode(
      'server_main',
      isCommerce ? 'Orders & Store Server' : isRealtime ? 'Core App Server' : 'Main Server',
      'service',
      'Runs core application business logic',
    )
    if (entryTargetId !== 'server_main') addLink(entryTargetId, 'server_main', 'REST')
    else addLink('client', 'server_main', 'HTTPS')
  }

  const computeId = isAutomation ? 'n8n_flow' : isAws && isK8s ? 'k8s' : 'server_main'

  if (isRealtime && !isAutomation && detailLevel !== 'low') {
    addNode('ws_hub', 'Live Chat Socket', 'websocket', 'Keeps persistent live connections')
    addLink('api_gw', 'ws_hub', 'WSS')
    addLink('ws_hub', computeId, 'Events')
  }

  if (isAi && !isAutomation) {
    addNode('ai_brain', 'AI Assistant', 'ai_agent', 'Runs LLM reasoning & RAG citations')
    addLink(computeId, 'ai_brain', 'Prompt')
  }

  if (isCommerce) {
    addNode('payments', 'Payment Processor', 'payment_gateway', 'Processes cards, UPI & payouts')
    addLink(computeId, 'payments', 'Charge API')
  }

  // Layer 3: Cache, Queue & Search
  if (detailLevel !== 'low') {
    addNode('cache', 'Fast Memory Cache', 'cache', 'Caches hot reads in RAM')
    addLink(computeId, 'cache', 'Cache Read')

    addNode('queue', isAws ? 'AWS Message Queue' : 'Task Queue', isAws ? 'aws_sqs_sns' : 'queue', 'Buffers async background jobs')
    addLink(computeId, 'queue', 'Enqueue')
    addNode('alerts', 'Email & Push Alerts', 'notifications', 'Sends OTPs, receipts & alerts')
    addLink('queue', 'alerts', 'Dispatch')
  }

  if (detailLevel === 'high') {
    addNode('search', 'Search Engine', 'search', 'Fast full-text & filtered search')
    addLink(computeId, 'search', 'Query')
  }

  // Layer 4: Databases & Storage
  const dbType: ModuleType = isAws ? 'aws_rds' : isCommerce ? 'postgres_sql' : 'database'
  addNode('primary_db', isAws ? 'AWS SQL Database' : isCommerce ? 'Orders SQL DB' : 'Main Database', dbType, 'Stores persistent application records')
  addLink(computeId, 'primary_db', 'SQL Read/Write')

  if (isAi) {
    addNode('vector_mem', 'AI Memory DB', 'vector_db', 'Stores embeddings for semantic RAG')
    addLink('ai_brain', 'vector_mem', 'k-NN Search')
  }

  if (isAnalytics && detailLevel !== 'low') {
    addNode('warehouse', 'Analytics Warehouse', 'data_warehouse', 'Crunches historical BI metrics')
    addLink('primary_db', 'warehouse', 'Nightly Sync')
  }

  if (detailLevel === 'high' || isAi || isCommerce) {
    addNode('files', isAws ? 'AWS File Bucket (S3)' : 'File & Media Storage', isAws ? 'aws_s3' : 'object_storage', 'Stores uploads, media & backups')
    addLink(computeId, 'files', 'Upload / Fetch')
  }

  if (detailLevel === 'high') {
    addNode('monitor', 'Health & Logs Monitor', 'monitoring', 'Tracks latency, errors & alerts')
    addLink(computeId, 'monitor', 'Telemetry')
  }

  // Close the loop back to Client device so user receives outputs & live pushes
  const responseSourceId = detailLevel !== 'low' ? 'api_gw' : computeId
  addLink(responseSourceId, 'client', isAi ? '200 SSE Stream' : '200 JSON Response')
  if (components.some((c) => c.id === 'ws_hub')) {
    addLink('ws_hub', 'client', 'WSS Live Push')
  }
  if (components.some((c) => c.id === 'alerts')) {
    addLink('alerts', 'client', 'Push Notification')
  }

  const clientOutput = isAi
    ? 'Client receives immediate HTTP 200 streamed Markdown tokens + RAG source citations via SSE, followed by saved conversation state.'
    : isCommerce
      ? 'Client renders HTTP 200 catalog/cart JSON, instant order confirmation ID ({ orderId, status, receiptUrl }), and live push shipping updates.'
      : isRealtime
        ? 'Client renders ranked feed/timeline JSON from Fast Memory Cache plus instant sub-second live presence & update events via WebSocket Push.'
        : isAutomation
          ? 'Client / Caller gets an immediate 202 Accepted job receipt JSON ({ executionId, status: "running" }) plus webhook callback / notification upon completion.'
          : 'Client receives HTTP 200 structured JSON payload ({ status: "ok", data, requestId }) returned cleanly through the Gateway, plus async Push Notifications.'

  const levelLabel = DETAIL_LEVEL_META[detailLevel].label
  return {
    summary: `Synthesized a ${levelLabel} closed-loop architecture (${components.length} components) with explicit response/push paths back to the User App. Add OPENROUTER_API_KEY in .env with npm run dev for live OpenRouter free-model generation.`,
    clientOutput,
    flow: [
      'User App sends requests cleanly through edge caching and API Gateway security.',
      'Backend compute processes requests using Fast Memory Cache before querying the database.',
      'Heavy tasks and alerts offload asynchronously through the Queue without blocking users.',
      'API Gateway, WebSocket Hub, and Push Alerts return JSON payloads, streams, and notifications back to the User App.',
    ],
    components,
    links,
    provider: 'local-fallback',
  }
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
    clientOutput:
      typeof raw.clientOutput === 'string' && raw.clientOutput.trim()
        ? raw.clientOutput.trim()
        : undefined,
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

  if (res.status === 404) {
    return hydrateGenerationResponse(
      synthesizeLocalArchitecture(normalizedDescription.trim(), detailLevel),
      detailLevel,
    )
  }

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

export interface SanitizedWorkspace {
  prompt: string
  detailLevel: DesignDetailLevel
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  summary: string
  clientOutput?: string
  flow: string[]
}

const UNSAFE_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

function parseJsonSafe(rawText: string): unknown {
  return JSON.parse(rawText, (key, value) => (UNSAFE_JSON_KEYS.has(key) ? undefined : value))
}

function clampCoord(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val)
    ? Math.max(-20000, Math.min(20000, Math.round(val)))
    : fallback
}

function clampInt(raw: unknown, min: number, max: number): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined
  return Math.max(min, Math.min(max, Math.round(raw)))
}

function pickEnum<T extends string>(raw: unknown, allowed: readonly T[]): T | undefined {
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : undefined
}

const VALID_QUEUE_BACKINGS: readonly QueueBacking[] = ['in_memory', 'disk_wal', 'managed_sqs', 'partitioned_log']
const VALID_DELIVERY_MODES: readonly DeliveryMode[] = ['fifo_one_by_one', 'concurrent_batch', 'priority_queue', 'pub_sub_fanout']
const VALID_BACKPRESSURE_POLICIES: readonly BackpressurePolicy[] = ['buffer_drop', 'shed_429', 'block_producer']
const VALID_EVICTION_POLICIES: readonly CacheEvictionPolicy[] = ['lru', 'lfu', 'ttl_only']
const VALID_CACHE_STRATEGIES: readonly CacheWriteStrategy[] = ['cache_aside', 'write_through', 'write_behind', 'read_through']
const VALID_ROUTING_ALGOS: readonly RoutingAlgorithm[] = ['round_robin', 'least_connections', 'ip_hash', 'weighted']
const VALID_TLS_MODES: readonly TlsTerminationMode[] = ['edge_tls', 'passthrough_mtls', 'none']
const VALID_REPLICATION_MODES: readonly ReplicationMode[] = ['single_primary', 'primary_read_replica', 'multi_az_sync', 'sharded_cluster']
const VALID_CONSISTENCY_MODES: readonly ConsistencyMode[] = ['strong_acid', 'read_committed', 'eventual']
const VALID_EXECUTION_MODES: readonly ExecutionMode[] = ['sync_blocking', 'async_non_blocking', 'streaming']
const VALID_SHARD_KEYS: readonly ShardKeyStrategy[] = ['consistent_hash', 'hash_mod', 'range_partition', 'geo_partition']
const VALID_INDEXING_STRATEGIES: readonly IndexingStrategy[] = ['btree_standard', 'covering_composite', 'partitioned_index', 'minimal_writes']

const NUMERIC_CONFIG_LIMITS: Array<[keyof ComponentRuntimeConfig, number, number]> = [
  ['memoryMb', 64, 262144],
  ['processingDelayMs', 1, 10000],
  ['networkLatencyMs', 0, 500],
  ['maxThroughputRps', 10, 1000000],
  ['instances', 1, 128],
  ['maxInstances', 1, 256],
  ['concurrencyLimit', 5, 5000],
  ['timeoutMs', 50, 30000],
  ['retryCount', 0, 5],
  ['batchSize', 1, 1000],
  ['maxQueueDepth', 50, 5000000],
  ['partitionCount', 1, 128],
  ['consumerConcurrency', 1, 64],
  ['cacheTtlSec', 5, 86400],
  ['cacheHitTargetPct', 10, 99],
  ['rateLimitRps', 50, 1000000],
  ['shardCount', 1, 64],
  ['readWriteSplitPct', 0, 95],
  ['replicationLagMs', 0, 2000],
  ['connectionPoolSize', 5, 5000],
  ['coldStartMs', 0, 10000],
]

const ENUM_CONFIG_ALLOWED: Array<[keyof ComponentRuntimeConfig, readonly string[]]> = [
  ['queueBacking', VALID_QUEUE_BACKINGS],
  ['deliveryMode', VALID_DELIVERY_MODES],
  ['backpressurePolicy', VALID_BACKPRESSURE_POLICIES],
  ['evictionPolicy', VALID_EVICTION_POLICIES],
  ['cacheWriteStrategy', VALID_CACHE_STRATEGIES],
  ['routingAlgorithm', VALID_ROUTING_ALGOS],
  ['tlsTermination', VALID_TLS_MODES],
  ['replicationMode', VALID_REPLICATION_MODES],
  ['consistencyMode', VALID_CONSISTENCY_MODES],
  ['executionMode', VALID_EXECUTION_MODES],
  ['shardKeyStrategy', VALID_SHARD_KEYS],
  ['indexingStrategy', VALID_INDEXING_STRATEGIES],
]

const BOOLEAN_CONFIG_KEYS: Array<keyof ComponentRuntimeConfig> = [
  'autoscalingEnabled',
  'circuitBreakerEnabled',
  'deadLetterEnabled',
  'compressionEnabled',
]

function sanitizeNodeConfig(raw: unknown): ComponentRuntimeConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const c = raw as Record<string, unknown>
  const out: Record<string, unknown> = {}

  for (const [key, min, max] of NUMERIC_CONFIG_LIMITS) {
    const val = clampInt(c[key], min, max)
    if (val !== undefined) out[key] = val
  }

  for (const [key, allowed] of ENUM_CONFIG_ALLOWED) {
    const val = pickEnum(c[key], allowed)
    if (val !== undefined) out[key] = val
  }

  for (const key of BOOLEAN_CONFIG_KEYS) {
    if (typeof c[key] === 'boolean') out[key] = c[key]
  }

  return Object.keys(out).length > 0 ? (out as ComponentRuntimeConfig) : undefined
}

export function sanitizeWorkspaceObject(raw: unknown): SanitizedWorkspace | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (!Array.isArray(record.nodes) || !Array.isArray(record.edges)) return null

  const seenNodeIds = new Set<string>()
  const nodes: DesignNode[] = []

  for (const item of record.nodes.slice(0, 250)) {
    if (!item || typeof item !== 'object') continue
    const n = item as Record<string, unknown>
    const id = typeof n.id === 'string' ? n.id.trim().slice(0, 80) : ''
    if (!id || seenNodeIds.has(id)) continue
    seenNodeIds.add(id)
    const rawType = typeof n.type === 'string' ? n.type : undefined
    const name = typeof n.name === 'string' && n.name.trim() ? n.name.trim().slice(0, 120) : 'Module'
    const desc = typeof n.desc === 'string' ? n.desc.trim().slice(0, 500) : ''
    const config = sanitizeNodeConfig(n.config)
    nodes.push({
      id,
      type: normalizeModuleType(rawType),
      name,
      desc,
      x: clampCoord(n.x, 240),
      y: clampCoord(n.y, 200),
      ...(config ? { config } : {}),
    })
  }

  const seenEdgeIds = new Set<string>()
  const edges: DesignEdge[] = []
  for (const item of record.edges.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const e = item as Record<string, unknown>
    const from = typeof e.from === 'string' ? e.from.trim() : ''
    const to = typeof e.to === 'string' ? e.to.trim() : ''
    if (!from || !to || from === to || !seenNodeIds.has(from) || !seenNodeIds.has(to)) continue
    const rawId =
      typeof e.id === 'string' && e.id.trim()
        ? e.id.trim().slice(0, 100)
        : `edge_${from}_${to}`
    if (seenEdgeIds.has(rawId)) continue
    seenEdgeIds.add(rawId)
    const label = typeof e.label === 'string' ? e.label.trim().slice(0, 80) : ''
    const waypoint =
      e.waypoint && typeof e.waypoint === 'object'
        ? {
            x: clampCoord((e.waypoint as Record<string, unknown>).x, 0),
            y: clampCoord((e.waypoint as Record<string, unknown>).y, 0),
          }
        : undefined
    const routeBend = e.routeBend === 'flip' ? 'flip' : e.routeBend === 'auto' ? 'auto' : undefined
    edges.push({ id: rawId, from, to, label, ...(waypoint ? { waypoint } : {}), ...(routeBend ? { routeBend } : {}) })
  }

  const groups: DesignGroup[] = []
  if (Array.isArray(record.groups)) {
    const seenGroupIds = new Set<string>()
    for (const item of record.groups.slice(0, 100)) {
      if (!item || typeof item !== 'object') continue
      const g = item as Record<string, unknown>
      const id = typeof g.id === 'string' ? g.id.trim().slice(0, 80) : ''
      if (!id || seenGroupIds.has(id)) continue
      const rawMembers = Array.isArray(g.nodeIds) ? g.nodeIds : []
      const nodeIds = rawMembers
        .filter((nid): nid is string => typeof nid === 'string' && seenNodeIds.has(nid))
      let bounds: DesignGroup['bounds']
      if (g.bounds && typeof g.bounds === 'object') {
        const b = g.bounds as Record<string, unknown>
        const bx = clampCoord(b.x, 0)
        const by = clampCoord(b.y, 0)
        const bw = clampInt(b.width, 120, 20000)
        const bh = clampInt(b.height, 80, 20000)
        if (bw !== undefined && bh !== undefined) {
          bounds = { x: bx, y: by, width: bw, height: bh }
        }
      }
      if (nodeIds.length === 0 && !bounds) continue
      seenGroupIds.add(id)
      const color =
        typeof g.color === 'string' && g.color in GROUP_COLOR_META
          ? (g.color as GroupColorId)
          : 'indigo'
      const name = typeof g.name === 'string' && g.name.trim() ? g.name.trim().slice(0, 80) : 'Group'
      groups.push({
        id,
        name,
        color,
        nodeIds: Array.from(new Set(nodeIds)),
        ...(bounds ? { bounds } : {}),
      })
    }
  }

  const detailLevel: DesignDetailLevel =
    record.detailLevel === 'low' || record.detailLevel === 'mid' || record.detailLevel === 'high'
      ? record.detailLevel
      : 'mid'

  const flow = Array.isArray(record.flow)
    ? record.flow
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 300))
        .slice(0, 12)
    : []

  return {
    prompt: typeof record.prompt === 'string' ? record.prompt.slice(0, 4000) : '',
    detailLevel,
    nodes,
    edges,
    groups,
    summary: typeof record.summary === 'string' ? record.summary.slice(0, 2000) : '',
    ...(typeof record.clientOutput === 'string' && record.clientOutput.trim()
      ? { clientOutput: record.clientOutput.trim().slice(0, 1500) }
      : {}),
    flow,
  }
}

export function sanitizeWorkspaceJson(rawText: string): SanitizedWorkspace | null {
  if (typeof rawText !== 'string' || rawText.length > 512 * 1024) return null
  const parsed = parseJsonSafe(rawText)
  return sanitizeWorkspaceObject(parsed)
}
