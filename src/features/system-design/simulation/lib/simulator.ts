import {
  computeNodeCapabilities,
  getComponentArchetype,
  resolveNodeConfig,
  type NodeCapabilitySnapshot,
} from '@/features/system-design/catalog/lib/componentConfig'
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
  utilizationPct: number
  effectiveCapacityRps: number
  hopLatencyMs: number
  activeShards: number
  activeInstances: number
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
  edgeTravelDurationSec: Record<string, number>
  estimatedLatencyMs: number
  p95LatencyMs: number
  p99LatencyMs: number
  effectiveThroughputRps: number
  cacheHitRatePct: number
  bottleneckCount: number
  optimizationScore: number
  optimizationTips: string[]
  overallStatus: 'healthy' | 'degraded' | 'overloaded'
  insight: string
  hasClientReturnPath: boolean
  clientDeviceOutput: string
}

/**
 * Analyzes the user's current architecture at a given traffic load (req/s)
 * and evaluates sharding, Little's Law concurrency, cache offload, queue pacing,
 * tail latency (p50/p95/p99), and structural optimization score.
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
      edgeTravelDurationSec: {},
      estimatedLatencyMs: 0,
      p95LatencyMs: 0,
      p99LatencyMs: 0,
      effectiveThroughputRps: 0,
      cacheHitRatePct: 0,
      bottleneckCount: 0,
      optimizationScore: 100,
      optimizationTips: [],
      overallStatus: 'healthy',
      insight: 'Add modules to the canvas to simulate request flow.',
      hasClientReturnPath: false,
      clientDeviceOutput:
        'Add a Client Device and wire request + response/push paths to preview what the device receives.',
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

  const hasType = (type: DesignNode['type']) => nodes.some((n) => n.type === type)
  const resolvedConfigById = new Map(
    nodes.map((node) => [node.id, resolveNodeConfig(node)] as const),
  )

  const dbNodes = nodes.filter((n) => getComponentArchetype(n.type) === 'database')
  const cacheNodes = nodes.filter((n) => n.type === 'cache' || n.type === 'aws_elasticache')
  const hasCache = cacheNodes.length > 0
  const hasCdn =
    hasType('cdn') ||
    hasType('cdn_edge_worker') ||
    hasType('aws_cloudfront') ||
    hasType('dns') ||
    hasType('aws_route53')
  const hasLoadBalancer =
    hasType('load_balancer') ||
    hasType('aws_alb') ||
    hasType('nginx_ingress') ||
    hasType('reverse_proxy') ||
    hasType('kubernetes') ||
    hasType('aws_eks') ||
    hasType('service_mesh')
  const hasGateway =
    hasType('api_gateway') ||
    hasType('aws_api_gateway') ||
    hasType('grpc_gateway') ||
    hasType('llm_gateway') ||
    hasType('graphql_api') ||
    hasType('reverse_proxy') ||
    hasType('nginx_ingress') ||
    hasType('firewall') ||
    hasType('aws_waf') ||
    hasType('circuit_breaker') ||
    hasType('rate_limiter')
  const hasAutoScaleCompute =
    hasType('aws_lambda') ||
    hasType('aws_ecs') ||
    hasType('aws_eks') ||
    hasType('kubernetes') ||
    hasType('service_mesh')
  const hasQueue = nodes.some((n) => getComponentArchetype(n.type) === 'queue')
  const hasMonitoring =
    hasType('monitoring') ||
    hasType('aws_cloudwatch') ||
    hasType('prometheus_grafana') ||
    hasType('opentelemetry_collector') ||
    hasType('audit_log')

  const cdnEdgeOffloadPct = hasCdn ? 22 : 0

  // Dynamic cache hit rate reacting to Cache RAM, hit targets, eviction, and CDN
  const cacheHitRatePct = hasCache
    ? Math.min(
        99,
        Math.max(
          15,
          Math.round(
            cacheNodes.reduce((sum, cNode) => {
              const cCfg = resolvedConfigById.get(cNode.id) ?? resolveNodeConfig(cNode)
              const ramBonus = cCfg.memoryMb >= 8192 ? 4 : cCfg.memoryMb < 1024 ? -12 : 0
              const lfuBonus = cCfg.evictionPolicy === 'lfu' ? 3 : 0
              return sum + (cCfg.cacheHitTargetPct ?? 82) + ramBonus + lfuBonus
            }, 0) /
              cacheNodes.length +
              (hasCdn ? 5 : 0),
          ),
        ),
      )
    : hasCdn
      ? 35
      : 0

  const hasWriteBehindCache = cacheNodes.some(
    (c) => (resolvedConfigById.get(c.id)?.cacheWriteStrategy ?? 'cache_aside') === 'write_behind',
  )
  const cacheOffloadMultiplier = hasCache
    ? Math.max(0.14, 1 - (cacheHitRatePct / 100) * 0.72 - (hasWriteBehindCache ? 0.14 : 0))
    : hasCdn
      ? 0.85
      : 1

  const dbClusterCount = dbNodes.reduce((acc, db) => {
    const cfg = resolvedConfigById.get(db.id)
    const shards = cfg?.replicationMode === 'sharded_cluster' ? Math.max(2, cfg.shardCount ?? 4) : 1
    const replicas =
      cfg?.replicationMode === 'primary_read_replica' || cfg?.replicationMode === 'sharded_cluster'
        ? Math.max(1, cfg.instances)
        : 1
    return acc + shards * replicas
  }, 0)

  const serviceCount = nodes
    .filter(
      (n) =>
        n.type === 'service' ||
        n.type === 'graphql_api' ||
        n.type === 'aws_ec2' ||
        n.type === 'docker' ||
        n.type === 'websocket' ||
        n.type === 'worker' ||
        n.type === 'temporal_workflow',
    )
    .reduce((acc, svc) => {
      const snap = computeNodeCapabilities(svc, trafficRps)
      return acc + snap.activeInstances
    }, 0)

  const nodeTelemetry: Record<string, NodeTelemetry> = {}
  const capabilityById = new Map<string, NodeCapabilitySnapshot>()
  const optimizationTipSet = new Set<string>()
  let bottleneckCount = 0
  let warnCount = 0
  let minSustainedRps = trafficRps
  let hasRetryAmplificationRisk = false
  let hasPoolExhaustion = false

  // First pass: evaluate per-node capacity & system design constraints
  for (const node of nodes) {
    const archetype = getComponentArchetype(node.type)
    const cfg = resolvedConfigById.get(node.id) ?? resolveNodeConfig(node)

    // Effective traffic reaching this tier
    let effectiveDemandRps = trafficRps
    if (archetype === 'database') {
      effectiveDemandRps = Math.max(1, Math.round(trafficRps * cacheOffloadMultiplier))
    } else if (archetype === 'compute' || archetype === 'cache') {
      effectiveDemandRps = Math.max(1, Math.round(trafficRps * (1 - cdnEdgeOffloadPct / 100)))
    } else if (node.type === 'worker' && hasQueue) {
      effectiveDemandRps = Math.max(1, Math.round(trafficRps * 0.85))
    }

    const snap = computeNodeCapabilities(node, trafficRps, effectiveDemandRps)
    capabilityById.set(node.id, snap)

    let health: NodeHealth = 'healthy'
    let reason = 'Operating cleanly within configured SLA and capacity.'

    const isDisconnected =
      (incomingCount.get(node.id) ?? 0) === 0 &&
      (outgoing.get(node.id)?.length ?? 0) === 0 &&
      nodes.length > 1

    if (isDisconnected) {
      health = 'warn'
      reason = 'Disconnected module — drag a connection handle to wire it into the flow.'
    } else if (node.type === 'client') {
      const hasReturnPath = (incomingCount.get(node.id) ?? 0) > 0
      const hasOutgoing = (outgoing.get(node.id)?.length ?? 0) > 0
      if (hasOutgoing && !hasReturnPath) {
        health = 'warn'
        reason =
          'Requests leave this client, but no return/response/push edge connects back — client stalls without visible output.'
        optimizationTipSet.add(
          `Add a return edge back to ${node.name} (e.g. "200 JSON Response", "SSE Stream", or "Push Notification") so the device receives output.`,
        )
      } else if (trafficRps >= 25000 && !hasCdn) {
        health = 'warn'
        reason = 'High global traffic without a CDN or CloudFront — origin serves static traffic.'
        optimizationTipSet.add('Add a CDN or CloudFront in front of Client to trim edge RTT by ~22%.')
      }
    } else if (cfg.timeoutMs < snap.hopLatencyMs * 1.15) {
      health = 'warn'
      reason = `Configured timeout (${cfg.timeoutMs}ms) is tight against hop latency (~${snap.hopLatencyMs}ms) — triggers premature retries.`
      optimizationTipSet.add(`Raise timeout on ${node.name} above ${Math.round(snap.hopLatencyMs * 2)}ms or lower processing delay.`)
    } else if (archetype === 'queue' && cfg.deliveryMode === 'fifo_one_by_one' && effectiveDemandRps > snap.effectiveCapacityRps) {
      const backlog = (effectiveDemandRps - snap.effectiveCapacityRps) * 3
      health = 'bottleneck'
      reason =
        backlog > (cfg.maxQueueDepth ?? 10000)
          ? `1-by-1 FIFO queue overflowing (${snap.effectiveCapacityRps.toLocaleString()} msg/s across ${snap.effectiveShards} partition(s)). Increase partitions, lower dispatch delay, or switch to Concurrent Batch.`
          : `1-by-1 FIFO ordering caps drain at ${snap.effectiveCapacityRps.toLocaleString()} msg/s (${cfg.processingDelayMs}ms × ${snap.effectiveShards}P).`
      optimizationTipSet.add(`Increase partitions or switch ${node.name} from 1-by-1 FIFO to Concurrent Batch for parallel drain.`)
    } else if (
      archetype === 'gateway' &&
      cfg.rateLimitRps !== undefined &&
      effectiveDemandRps > cfg.rateLimitRps * snap.activeInstances
    ) {
      health = 'bottleneck'
      reason = `Configured rate limit (${(cfg.rateLimitRps * snap.activeInstances).toLocaleString()} req/s) is shedding ${effectiveDemandRps.toLocaleString()} req/s.`
      optimizationTipSet.add(`Scale gateway instances or raise rateLimitRps on ${node.name} to match ${effectiveDemandRps.toLocaleString()} req/s.`)
    } else if (snap.utilizationPct > 100) {
      health = 'bottleneck'
      if (archetype === 'database') {
        const shardHint =
          cfg.replicationMode !== 'sharded_cluster'
            ? 'Enable Sharded Cluster (4+ shards) or attach a Cache.'
            : 'Increase Shard Count, switch to Consistent Hash, or add Read Replicas.'
        reason = `DB load (${effectiveDemandRps.toLocaleString()} req/s) exceeds ${snap.effectiveShards}-shard capacity (${snap.effectiveCapacityRps.toLocaleString()} req/s). ${shardHint}`
        optimizationTipSet.add(`Shard ${node.name} (${snap.effectiveShards === 1 ? '4+ shards' : 'more shards'}) or add Read Replicas + Cache offload.`)
      } else {
        reason = `Capacity (${snap.effectiveCapacityRps.toLocaleString()} req/s across ${snap.activeInstances} instance(s)) exceeded by ${effectiveDemandRps.toLocaleString()} req/s.`
        optimizationTipSet.add(`Enable Autoscaling or increase instances/throughput on ${node.name}.`)
      }
    } else if (archetype === 'database' && snap.estimatedActiveConns > snap.poolCapacityConns) {
      health = 'bottleneck'
      hasPoolExhaustion = true
      reason = `Connection pool exhausted: ~${snap.estimatedActiveConns} active queries vs ${snap.poolCapacityConns} pooled slots (Little's Law). Raise Pool Size or optimize query ms.`
      optimizationTipSet.add(`Increase Connection Pool Size or add Covering Indexes on ${node.name} to cut active connections.`)
    } else if (
      archetype === 'database' &&
      cfg.replicationMode === 'sharded_cluster' &&
      cfg.shardKeyStrategy === 'range_partition' &&
      snap.utilizationPct >= 65
    ) {
      health = 'warn'
      reason = `Range partitioning introduces ${snap.shardSkewFactor}× hot-shard skew at ${snap.utilizationPct}% load — switch shard key to Consistent Hash.`
      optimizationTipSet.add(`Switch ${node.name} shard key from Range Partition to Consistent Hash to eliminate hot-shard skew.`)
    } else if (
      archetype === 'database' &&
      cfg.consistencyMode === 'strong_acid' &&
      (cfg.replicationLagMs ?? 0) > 50
    ) {
      health = 'warn'
      reason = `Strong ACID with ${cfg.replicationLagMs}ms replication lag stalls primary/replica sync reads — tune lag ≤20ms or use Read Committed.`
      optimizationTipSet.add(`Lower replication lag ≤20ms or use Read Committed on ${node.name}.`)
    } else if (snap.utilizationPct >= 80) {
      health = 'warn'
      reason = `High utilization (${snap.utilizationPct}% of ${snap.effectiveCapacityRps.toLocaleString()} req/s). Scale instances/shards or enable Autoscaling.`
      if (archetype === 'database') {
        optimizationTipSet.add(`Consider Read Replicas or Horizontal Sharding on ${node.name} before load spikes.`)
      }
    } else if (archetype === 'queue' && cfg.deadLetterEnabled === false && snap.utilizationPct >= 60) {
      health = 'warn'
      reason = 'Dead-Letter Queue (DLQ) disabled under elevated load — poisoned messages risk silent loss.'
      optimizationTipSet.add(`Enable Dead-Letter Queue (DLQ) on ${node.name} for safe retry recovery.`)
    } else if (
      (node.type === 'service' ||
        node.type === 'graphql_api' ||
        node.type === 'aws_ec2' ||
        node.type === 'docker' ||
        node.type === 'websocket') &&
      trafficRps >= 20000 &&
      !hasLoadBalancer &&
      !hasAutoScaleCompute &&
      serviceCount <= 2
    ) {
      health = 'bottleneck'
      reason = 'High traffic without a Load Balancer or Kubernetes — risk of uneven saturation.'
      optimizationTipSet.add('Insert a Load Balancer or Kubernetes orchestrator to balance service pods.')
    } else if (
      (node.type === 'service' ||
        node.type === 'graphql_api' ||
        node.type === 'aws_ec2' ||
        node.type === 'docker' ||
        node.type === 'websocket') &&
      trafficRps >= 5000 &&
      !hasGateway &&
      !hasLoadBalancer &&
      !hasAutoScaleCompute
    ) {
      health = 'warn'
      reason = 'Consider adding an API Gateway or Load Balancer for rate limiting and circuit breaking.'
    } else if (archetype === 'database' && trafficRps >= 10000 && !hasCache && dbClusterCount <= 1) {
      health = 'bottleneck'
      reason = 'Single primary DB under heavy read/write load — add a Cache, Read Replicas, or Sharding.'
      optimizationTipSet.add(`Add a Cache layer or enable Sharded Cluster on ${node.name}.`)
    } else if (archetype === 'cache' && cfg.memoryMb <= 512 && trafficRps >= 15000) {
      health = 'warn'
      reason = `Only ${cfg.memoryMb}MB cache RAM at ${trafficRps.toLocaleString()} req/s — hot keys face early eviction.`
      optimizationTipSet.add(`Increase ${node.name} RAM to 4GB+ and use LFU eviction for hot-key retention.`)
    }

    if (health === 'bottleneck') {
      bottleneckCount += 1
      minSustainedRps = Math.min(minSustainedRps, snap.effectiveCapacityRps)
    } else if (health === 'warn') {
      warnCount += 1
    }

    nodeTelemetry[node.id] = {
      health,
      reason,
      utilizationPct: snap.utilizationPct,
      effectiveCapacityRps: snap.effectiveCapacityRps,
      hopLatencyMs: snap.hopLatencyMs,
      activeShards: snap.effectiveShards,
      activeInstances: snap.activeInstances,
    }
  }

  // Detect retry storm risk when bottlenecks exist without circuit breakers
  const hasCircuitBreaker = nodes.some((n) => resolvedConfigById.get(n.id)?.circuitBreakerEnabled)
  const maxRetries = Math.max(0, ...nodes.map((n) => resolvedConfigById.get(n.id)?.retryCount ?? 0))
  if (bottleneckCount > 0 && !hasCircuitBreaker && maxRetries >= 2) {
    hasRetryAmplificationRisk = true
    optimizationTipSet.add('Enable Circuit Breaker on Gateway/Services to stop retry-storm cascade failures.')
  }
  if (!hasMonitoring && trafficRps >= 10000) {
    optimizationTipSet.add('Add Monitoring / Observability to track p95/p99 tail latency and shard skew.')
  }

  // Latency model: p50, p95, and p99 reacting to hop delays, queuing, sharding, retries & circuit breakers
  const traversedNodeIds = new Set(steps.flatMap((s) => s.nodeIds))
  const latencyNodes =
    traversedNodeIds.size > 0
      ? nodes.filter((n) => traversedNodeIds.has(n.id))
      : nodes

  const hopLatencySum = latencyNodes.reduce(
    (sum, node) => sum + (capabilityById.get(node.id)?.hopLatencyMs ?? 12),
    0,
  )
  const avgUtil =
    latencyNodes.length > 0
      ? latencyNodes.reduce((s, n) => s + (capabilityById.get(n.id)?.utilizationPct ?? 30), 0) /
        latencyNodes.length
      : 30

  // M/M/1 queueing inflation factor at high utilization
  const rho = Math.min(0.92, Math.max(0.05, avgUtil / 120))
  const queueingMultiplier = 1 / (1 - rho * 0.55)

  let baseLatency =
    14 +
    Math.round(Math.log10(Math.max(100, trafficRps)) * 7) +
    Math.round(hopLatencySum * 0.6 * queueingMultiplier)

  if (hasCdn) baseLatency -= 10
  if (hasCache) baseLatency -= Math.round(cacheHitRatePct * 0.22)
  if (hasLoadBalancer || hasAutoScaleCompute) baseLatency -= 5
  if (dbClusterCount > 1) baseLatency -= 6
  baseLatency += bottleneckCount * 42
  if (hasRetryAmplificationRisk) baseLatency += 28

  const estimatedLatencyMs = Math.max(10, Math.round(baseLatency))
  const tailSpreadFactor =
    1.55 +
    bottleneckCount * 0.65 +
    (hasRetryAmplificationRisk ? 0.55 : 0) +
    (hasPoolExhaustion ? 0.5 : 0) +
    (nodes.some((n) => resolvedConfigById.get(n.id)?.deliveryMode === 'fifo_one_by_one') ? 0.25 : 0)

  const p95LatencyMs = Math.max(estimatedLatencyMs + 6, Math.round(estimatedLatencyMs * tailSpreadFactor))
  const p99LatencyMs = Math.max(
    p95LatencyMs + 10,
    Math.round(p95LatencyMs * (1.32 + bottleneckCount * 0.25)),
  )

  const effectiveThroughputRps =
    bottleneckCount > 0
      ? Math.max(1, Math.min(trafficRps, minSustainedRps))
      : trafficRps

  // Overall Optimization Score (0..100) rewarding low latency, high throughput, sharding, caching, and resilience
  let score = 100
  score -= bottleneckCount * 22
  score -= warnCount * 6
  if (hasRetryAmplificationRisk) score -= 10
  if (estimatedLatencyMs > 180) score -= Math.min(18, Math.round((estimatedLatencyMs - 180) / 20))
  if (p99LatencyMs > 450) score -= Math.min(10, Math.round((p99LatencyMs - 450) / 60))
  if (trafficRps >= 10000 && !hasCache) score -= 6
  if (trafficRps >= 20000 && dbNodes.length > 0 && dbClusterCount <= 1) score -= 8
  const optimizationScore = Math.max(8, Math.min(100, Math.round(score)))

  const overallStatus =
    bottleneckCount > 0
      ? 'overloaded'
      : warnCount > 0
        ? 'degraded'
        : 'healthy'

  const optimizationTips = Array.from(optimizationTipSet).slice(0, 4)

  let insight = 'Architecture is well-tuned for current load.'
  if (optimizationTips.length > 0) {
    insight = optimizationTips[0]
  } else if (optimizationScore >= 92) {
    insight = `Optimized (${optimizationScore}/100): p95 ${p95LatencyMs}ms, zero bottlenecks at ${trafficRps.toLocaleString()} req/s.`
  }

  // Classify each edge's animated packet kind & travel duration from node hop latency + queue ordering
  const edgePacketKinds: Record<string, PacketKind> = {}
  const edgeTravelDurationSec: Record<string, number> = {}
  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from)
    const toNode = nodeById.get(edge.to)
    const label = edge.label.toLowerCase()
    const targetTelemetry = toNode ? nodeTelemetry[toNode.id] : undefined

    const fromCfg = fromNode ? resolvedConfigById.get(fromNode.id) : undefined
    const toCfg = toNode ? resolvedConfigById.get(toNode.id) : undefined
    const fromHop = fromNode ? (capabilityById.get(fromNode.id)?.hopLatencyMs ?? 12) : 12
    const toHop = toNode ? (capabilityById.get(toNode.id)?.hopLatencyMs ?? 12) : 12
    const combinedMs = fromHop + toHop

    let travelSec = 0.55 + Math.log10(Math.max(2, combinedMs)) * 0.68
    if (
      fromCfg?.deliveryMode === 'fifo_one_by_one' ||
      toCfg?.deliveryMode === 'fifo_one_by_one'
    ) {
      travelSec += 0.42
    } else if (
      fromCfg?.deliveryMode === 'concurrent_batch' ||
      toCfg?.deliveryMode === 'concurrent_batch'
    ) {
      travelSec = Math.max(0.5, travelSec - 0.16)
    }
    edgeTravelDurationSec[edge.id] = Number(Math.min(4.5, Math.max(0.5, travelSec)).toFixed(2))

    if (targetTelemetry?.health === 'bottleneck') {
      edgePacketKinds[edge.id] = 'failed'
    } else if (
      toNode?.type === 'queue' ||
      fromNode?.type === 'queue' ||
      toNode?.type === 'kafka_broker' ||
      fromNode?.type === 'kafka_broker' ||
      toNode?.type === 'rabbitmq_broker' ||
      fromNode?.type === 'rabbitmq_broker' ||
      toNode?.type === 'aws_sqs_sns' ||
      fromNode?.type === 'aws_sqs_sns' ||
      toNode?.type === 'aws_kinesis' ||
      fromNode?.type === 'aws_kinesis' ||
      toNode?.type === 'aws_eventbridge' ||
      fromNode?.type === 'aws_eventbridge' ||
      toNode?.type === 'dlq' ||
      toNode?.type === 'cdc_connector' ||
      fromNode?.type === 'cdc_connector' ||
      toNode?.type === 'event_stream' ||
      fromNode?.type === 'event_stream' ||
      toNode?.type === 'worker' ||
      toNode?.type === 'blob_cdn_origin' ||
      toNode?.type === 'n8n' ||
      toNode?.type === 'zapier_make' ||
      toNode?.type === 'temporal_workflow' ||
      toNode?.type === 'aws_step_functions' ||
      toNode?.type === 'airflow_etl' ||
      toNode?.type === 'etl_pipeline' ||
      toNode?.type === 'rag_indexer' ||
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
      toNode?.type === 'aws_redshift' ||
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
      toNode?.type === 'aws_elasticache' ||
      toNode?.type === 'search' ||
      toNode?.type === 'ai_agent' ||
      /read|cache|query|lookup|fetch|rag|llm|prompt/.test(label)
    ) {
      edgePacketKinds[edge.id] = 'pull_query'
    } else if (
      toNode?.type === 'client' ||
      /response|push|notify|200|ack|return|reply|stream|deliver|output/.test(label)
    ) {
      edgePacketKinds[edge.id] = 'response'
    } else {
      edgePacketKinds[edge.id] = 'request'
    }
  }

  const clientIds = new Set(clients.map((c) => c.id))
  const clientReturnEdges = edges.filter(
    (e) => nodeById.has(e.from) && nodeById.has(e.to) && clientIds.has(e.to),
  )
  const hasExplicitClientReturn = clientReturnEdges.length > 0
  const hasClientReturnPath =
    clients.length === 0 ? edges.length > 0 : hasExplicitClientReturn

  const returnChannels = clientReturnEdges
    .map((e) => {
      const fromName = nodeById.get(e.from)?.name ?? 'Backend'
      const edgeLabel = e.label?.trim() || 'Response'
      return `${fromName} (${edgeLabel})`
    })
    .slice(0, 3)

  let clientDeviceOutput = ''
  if (clients.length === 0) {
    clientDeviceOutput =
      'No Client Device node on the canvas — add a Client Device and wire return links (e.g. 200 JSON, WSS Push) to observe end-user output.'
  } else if (edges.length === 0) {
    clientDeviceOutput =
      'Client Device is unconnected — wire outbound requests and a return link so the device can receive responses.'
  } else if (!hasExplicitClientReturn) {
    clientDeviceOutput =
      'One-way pipeline detected: data flows into backend containers, but 0 return links come back to the Client Device. The device sees a hanging loading spinner or HTTP 504 timeout until you wire a Response, Stream, or Push edge back to Client.'
  } else if (bottleneckCount > 0) {
    clientDeviceOutput = `Degraded response via ${returnChannels.join(', ')}: device sees intermittent HTTP 503 / timeout spikes (p95 ${p95LatencyMs}ms, goodput ${effectiveThroughputRps.toLocaleString()}/${trafficRps.toLocaleString()} rps) until overloaded tiers are scaled.`
  } else if (
    clientReturnEdges.some((e) =>
      /wss|websocket|ws|stream|sse|token|live|push|notify/.test(e.label.toLowerCase()),
    )
  ) {
    clientDeviceOutput = `Live closed-loop output via ${returnChannels.join(', ')}: client device receives real-time pushed events / streamed updates at ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95)${hasCache || hasCdn ? ` with ${cacheHitRatePct}% edge/cache offload` : ''}.`
  } else {
    clientDeviceOutput = `Healthy closed-loop output via ${returnChannels.join(', ')}: client device renders HTTP 200 JSON/UI state in ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95)${hasCache || hasCdn ? `, ${cacheHitRatePct}% served fast from cache/CDN` : ''}.`
  }

  return {
    steps,
    nodeTelemetry,
    edgePacketKinds,
    edgeTravelDurationSec,
    estimatedLatencyMs,
    p95LatencyMs,
    p99LatencyMs,
    effectiveThroughputRps,
    cacheHitRatePct,
    bottleneckCount,
    optimizationScore,
    optimizationTips,
    overallStatus,
    insight,
    hasClientReturnPath,
    clientDeviceOutput,
  }
}
