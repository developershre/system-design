import type { DesignEdge, DesignNode } from '@/features/system-design/types'

export type NodeHealth = 'healthy' | 'warn' | 'bottleneck'

export type PacketKind =
  | 'request'
  | 'response'
  | 'pull_query'
  | 'write'
  | 'async_job'
  | 'failed'

export interface NodeTelemetry {
  health: NodeHealth
  reason: string
}

/** Per-node live measurements produced by the simulation engine each tick. */
export interface LiveNodeMetrics {
  /** Completed requests per second (including cache hits), EWMA-smoothed. */
  rps: number
  /** Requests waiting in this node's queue right now. */
  queueDepth: number
  /** 0–1 blend of offered load and queue fill. */
  saturation: number
  /** 95th percentile of recently observed service + queueing latency. */
  p95Ms: number
  /** Fraction of processed requests that failed (0–1). */
  errorRate: number
  /** Hit ratio for cache-like nodes, otherwise null. */
  hitRate: number | null
  /** Active replicas (autoscalers adjust this live). */
  replicas: number
  /** Milliseconds until a scheduler's next fire, otherwise null. */
  nextFireMs: number | null
}

/** Global live measurements aggregated across the whole design. */
export interface LiveStats {
  /** Requests per second completed at the design's sinks. */
  throughputRps: number
  /** Requests per second injected by traffic sources. */
  ingressRps: number
  /** End-to-end 95th percentile latency across sinks. */
  p95Ms: number
  /** Global failure fraction (0–1). */
  errorRate: number
}

export interface SimulationStep {
  index: number
  edgeIds: string[]
  nodeIds: string[]
  description: string
}

export interface SimulationReport {
  steps: SimulationStep[]
  nodeTelemetry: Record<string, NodeTelemetry>
  edgePacketKinds: Record<string, PacketKind>
  estimatedLatencyMs: number
  cacheHitRatePct: number
  bottleneckCount: number
  overallStatus: 'healthy' | 'degraded' | 'overloaded'
  insight: string
  /** Fresh each engine tick — consumed by the inspector's live metrics. */
  nodeMetrics: Record<string, LiveNodeMetrics>
  /** Fresh each engine tick — global readouts for the status bar. */
  liveStats: LiveStats
}

/** Report used when the canvas has no modules. */
export function emptySimulationReport(): SimulationReport {
  return {
    steps: [],
    nodeTelemetry: {},
    edgePacketKinds: {},
    estimatedLatencyMs: 0,
    cacheHitRatePct: 0,
    bottleneckCount: 0,
    overallStatus: 'healthy',
    insight: 'Add modules to the canvas to simulate request flow.',
    nodeMetrics: {},
    liveStats: { throughputRps: 0, ingressRps: 0, p95Ms: 0, errorRate: 0 },
  }
}

/**
 * Breadth-first hop description of how a request traverses the graph.
 * Pure topology + traffic narrative — rebuilt only when the graph changes,
 * so referentially-stable for canvas packet animations.
 */
export function buildHopSteps(
  nodes: DesignNode[],
  edges: DesignEdge[],
  trafficRps: number,
): SimulationStep[] {
  if (nodes.length === 0) return []

  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const outgoing = new Map<string, DesignEdge[]>()
  const incomingCount = new Map<string, number>()

  for (const node of nodes) {
    outgoing.set(node.id, [])
    incomingCount.set(node.id, 0)
  }
  for (const edge of edges) {
    if (!nodeById.has(edge.from) || !nodeById.has(edge.to)) continue
    outgoing.get(edge.from)?.push(edge)
    incomingCount.set(edge.to, (incomingCount.get(edge.to) ?? 0) + 1)
  }

  // Start BFS from client nodes; fallback to root nodes (0 incoming edges) or first node
  const clients = nodes.filter((n) => n.type === 'client')
  const roots =
    clients.length > 0
      ? clients
      : nodes.filter((n) => (incomingCount.get(n.id) ?? 0) === 0)
  const startNodes = roots.length > 0 ? roots : [nodes[0]]

  const steps: SimulationStep[] = []
  const visitedNodes = new Set<string>(startNodes.map((n) => n.id))
  const visitedEdges = new Set<string>()

  steps.push({
    index: 0,
    edgeIds: [],
    nodeIds: startNodes.map((n) => n.id),
    description: `Client requests arrive (${trafficRps.toLocaleString()} req/s) at ${startNodes.map((n) => n.name).join(', ')}.`,
  })

  let frontier = startNodes.map((n) => n.id)
  let hop = 1

  while (frontier.length > 0 && hop <= 10) {
    const nextFrontier: string[] = []
    const stepEdges: DesignEdge[] = []

    for (const fromId of frontier) {
      for (const edge of outgoing.get(fromId) ?? []) {
        if (visitedEdges.has(edge.id)) continue
        visitedEdges.add(edge.id)
        stepEdges.push(edge)
        if (!visitedNodes.has(edge.to)) {
          visitedNodes.add(edge.to)
          nextFrontier.push(edge.to)
        }
      }
    }

    if (stepEdges.length === 0) break

    const activeNodeIds = Array.from(
      new Set(stepEdges.flatMap((e) => [e.from, e.to])),
    )
    const sampleLabels = Array.from(
      new Set(stepEdges.map((e) => e.label).filter(Boolean)),
    ).slice(0, 3)

    const targetNames = Array.from(
      new Set(stepEdges.map((e) => nodeById.get(e.to)?.name ?? e.to)),
    )

    steps.push({
      index: hop,
      edgeIds: stepEdges.map((e) => e.id),
      nodeIds: activeNodeIds,
      description: `Hop ${hop}: Flow routes to ${targetNames.slice(0, 3).join(', ')}${
        targetNames.length > 3 ? ` (+${targetNames.length - 3} more)` : ''
      }${sampleLabels.length > 0 ? ` via ${sampleLabels.join(', ')}` : ''}.`,
    })

    frontier = nextFrontier
    hop += 1
  }

  return steps
}

/**
 * Static classification of an edge's animated packet kind based on the
 * connected node roles and the edge label. Health-based overrides
 * (e.g. 'failed' into a bottleneck) are applied by the engine.
 */
export function classifyEdgeKinds(
  nodes: DesignNode[],
  edges: DesignEdge[],
): Record<string, PacketKind> {
  const nodeById = new Map(nodes.map((n) => [n.id, n]))
  const kinds: Record<string, PacketKind> = {}

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from)
    const toNode = nodeById.get(edge.to)
    const label = (edge.label ?? '').toLowerCase()

    if (
      toNode?.type === 'queue' ||
      fromNode?.type === 'queue' ||
      toNode?.type === 'aws_sqs_sns' ||
      fromNode?.type === 'aws_sqs_sns' ||
      toNode?.type === 'event_stream' ||
      fromNode?.type === 'event_stream' ||
      toNode?.type === 'worker' ||
      toNode?.type === 'n8n' ||
      toNode?.type === 'zapier_make' ||
      toNode?.type === 'temporal_workflow' ||
      toNode?.type === 'airflow_etl' ||
      toNode?.type === 'rpa_bot' ||
      fromNode?.type === 'cron' ||
      /queue|sqs|sns|kafka|stream|worker|n8n|zapier|temporal|airflow|etl|dag|rpa|cron|fan-out|async|job|event|trigger/.test(
        label,
      )
    ) {
      kinds[edge.id] = 'async_job'
    } else if (
      toNode?.type === 'database' ||
      toNode?.type === 'aws_rds' ||
      toNode?.type === 'postgres_sql' ||
      toNode?.type === 'mongodb_nosql' ||
      toNode?.type === 'timeseries_db' ||
      toNode?.type === 'graph_db' ||
      toNode?.type === 'aws_dynamodb' ||
      toNode?.type === 'vector_db' ||
      toNode?.type === 'data_warehouse' ||
      toNode?.type === 'aws_s3' ||
      toNode?.type === 'object_storage' ||
      toNode?.type === 'payment_gateway' ||
      toNode?.type === 'audit_log' ||
      /write|insert|persist|sql|mongo|postgres|neo4j|s3|dynamo|vector|warehouse|audit|pay|ledger|fan-out write/.test(
        label,
      )
    ) {
      kinds[edge.id] = 'write'
    } else if (
      toNode?.type === 'cache' ||
      toNode?.type === 'search' ||
      toNode?.type === 'ai_agent' ||
      /read|cache|query|lookup|fetch|rag|llm|prompt/.test(label)
    ) {
      kinds[edge.id] = 'pull_query'
    } else if (toNode?.type === 'client' || /response|push|notify/.test(label)) {
      kinds[edge.id] = 'response'
    } else {
      kinds[edge.id] = 'request'
    }
  }

  return kinds
}
