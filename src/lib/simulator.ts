import type { DesignEdge, DesignNode } from '@/types/design'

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
}

/**
 * Analyzes the user's current (potentially modified) graph at a given traffic load (req/s)
 * and computes step-by-step request traversal plus live bottlenecks and latency estimates.
 */
export function analyzeAndSimulate(
  nodes: DesignNode[],
  edges: DesignEdge[],
  trafficRps: number,
): SimulationReport {
  if (nodes.length === 0) {
    return {
      steps: [],
      nodeTelemetry: {},
      edgePacketKinds: {},
      estimatedLatencyMs: 0,
      cacheHitRatePct: 0,
      bottleneckCount: 0,
      overallStatus: 'healthy',
      insight: 'Add modules to the canvas to simulate request flow.',
    }
  }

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

  // Evaluate architectural resilience for the selected traffic RPS
  const hasType = (type: DesignNode['type']) => nodes.some((n) => n.type === type)
  const dbCount = nodes.filter(
    (n) =>
      n.type === 'database' ||
      n.type === 'aws_rds' ||
      n.type === 'postgres_sql' ||
      n.type === 'mongodb_nosql' ||
      n.type === 'timeseries_db' ||
      n.type === 'graph_db' ||
      n.type === 'data_warehouse',
  ).length
  const hasDynamo = hasType('aws_dynamodb') || hasType('vector_db')
  const serviceCount = nodes.filter(
    (n) =>
      n.type === 'service' ||
      n.type === 'graphql_api' ||
      n.type === 'aws_ec2' ||
      n.type === 'docker' ||
      n.type === 'websocket' ||
      n.type === 'worker' ||
      n.type === 'temporal_workflow',
  ).length
  const hasAutoScaleCompute = hasType('aws_lambda') || hasType('kubernetes') || hasType('service_mesh')
  const hasLoadBalancer =
    hasType('load_balancer') || hasType('reverse_proxy') || hasType('kubernetes') || hasType('service_mesh')
  const hasGateway =
    hasType('api_gateway') || hasType('graphql_api') || hasType('reverse_proxy') || hasType('firewall')
  const hasCache = hasType('cache')
  const hasCdn = hasType('cdn') || hasType('aws_cloudfront') || hasType('dns')
  const hasQueue =
    hasType('queue') ||
    hasType('aws_sqs_sns') ||
    hasType('event_stream') ||
    hasType('temporal_workflow') ||
    hasType('airflow_etl')
  const hasSearch = hasType('search') || hasType('vector_db') || hasType('graph_db')
  const hasMonitoring = hasType('monitoring') || hasType('audit_log')

  const nodeTelemetry: Record<string, NodeTelemetry> = {}
  let bottleneckCount = 0

  for (const node of nodes) {
    let health: NodeHealth = 'healthy'
    let reason = 'Operating within healthy capacity.'

    if (
      node.type === 'service' ||
      node.type === 'graphql_api' ||
      node.type === 'aws_ec2' ||
      node.type === 'docker' ||
      node.type === 'websocket'
    ) {
      if (trafficRps >= 20000 && !hasLoadBalancer && !hasAutoScaleCompute && serviceCount <= 2) {
        health = 'bottleneck'
        reason = 'High traffic without a Load Balancer or Kubernetes — risk of saturation.'
      } else if (trafficRps >= 5000 && !hasGateway && !hasLoadBalancer && !hasAutoScaleCompute) {
        health = 'warn'
        reason = 'Consider adding an API Gateway or Load Balancer for rate limiting and routing.'
      } else if (trafficRps >= 25000 && !hasQueue) {
        health = 'warn'
        reason = 'Heavy sync work at high RPS — offload background tasks to a Queue or SQS.'
      }
    } else if (
      node.type === 'database' ||
      node.type === 'aws_rds' ||
      node.type === 'postgres_sql' ||
      node.type === 'mongodb_nosql' ||
      node.type === 'timeseries_db' ||
      node.type === 'graph_db'
    ) {
      if (trafficRps >= 10000 && !hasCache && !hasDynamo && dbCount === 1) {
        health = 'bottleneck'
        reason = 'Single DB under heavy read/write load — add a Cache or Read Replica.'
      } else if (trafficRps >= 3000 && !hasCache && dbCount === 1) {
        health = 'warn'
        reason = 'Direct DB reads rising — adding a Cache will cut query load.'
      } else if (trafficRps >= 50000 && dbCount === 1) {
        health = 'bottleneck'
        reason = 'Single primary DB at 50k+ req/s — add Read Replicas or shard storage.'
      }
    } else if (node.type === 'client' && trafficRps >= 25000 && !hasCdn) {
      health = 'warn'
      reason = 'High global traffic without a CDN or CloudFront — static assets add origin latency.'
    } else if ((incomingCount.get(node.id) ?? 0) === 0 && (outgoing.get(node.id)?.length ?? 0) === 0 && nodes.length > 1) {
      health = 'warn'
      reason = 'Disconnected module — drag a connection handle to wire it into the flow.'
    }

    if (health === 'bottleneck') bottleneckCount += 1
    nodeTelemetry[node.id] = { health, reason }
  }

  // Latency model reacting dynamically to user's edits
  let baseLatency = 42 + Math.round(Math.log10(Math.max(100, trafficRps)) * 18)
  if (hasCdn) baseLatency -= 16
  if (hasCache) baseLatency -= 24
  if (hasLoadBalancer || hasAutoScaleCompute) baseLatency -= 8
  if (hasSearch) baseLatency -= 6
  if (hasQueue) baseLatency -= 8
  if (dbCount > 1 || hasDynamo) baseLatency -= 12
  baseLatency += bottleneckCount * 58

  const estimatedLatencyMs = Math.max(18, baseLatency)
  const cacheHitRatePct = hasCache ? (hasCdn ? 88 : 76) : hasCdn ? 35 : 0
  const overallStatus =
    bottleneckCount > 0
      ? 'overloaded'
      : Object.values(nodeTelemetry).some((t) => t.health === 'warn')
        ? 'degraded'
        : 'healthy'

  let insight = 'Architecture handles this traffic smoothly.'
  if (bottleneckCount > 0) {
    if (!hasCache) {
      insight = 'Bottleneck detected: add a Cache or Read Replica to relieve Database pressure.'
    } else if (!hasLoadBalancer) {
      insight = 'Bottleneck detected: add a Load Balancer or Kubernetes to distribute traffic.'
    } else {
      insight = 'High scale pressure: add a Read Replica or async Queue to absorb spikes.'
    }
  } else if (!hasMonitoring && trafficRps >= 10000) {
    insight = 'Tip: add Monitoring to track tail latency and queue lag at high traffic.'
  }

  // Classify each edge's animated packet kind based on connected node roles & labels
  const edgePacketKinds: Record<string, PacketKind> = {}
  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from)
    const toNode = nodeById.get(edge.to)
    const label = edge.label.toLowerCase()
    const targetTelemetry = toNode ? nodeTelemetry[toNode.id] : undefined

    if (targetTelemetry?.health === 'bottleneck') {
      edgePacketKinds[edge.id] = 'failed'
    } else if (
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
      edgePacketKinds[edge.id] = 'async_job'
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
      edgePacketKinds[edge.id] = 'write'
    } else if (
      toNode?.type === 'cache' ||
      toNode?.type === 'search' ||
      toNode?.type === 'ai_agent' ||
      /read|cache|query|lookup|fetch|rag|llm|prompt/.test(label)
    ) {
      edgePacketKinds[edge.id] = 'pull_query'
    } else if (toNode?.type === 'client' || /response|push|notify/.test(label)) {
      edgePacketKinds[edge.id] = 'response'
    } else {
      edgePacketKinds[edge.id] = 'request'
    }
  }

  return {
    steps,
    nodeTelemetry,
    edgePacketKinds,
    estimatedLatencyMs,
    cacheHitRatePct,
    bottleneckCount,
    overallStatus,
    insight,
  }
}
