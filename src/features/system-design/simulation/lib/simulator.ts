import {
  computeNodeCapabilities,
  getComponentArchetype,
  resolveNodeConfig,
  type NodeCapabilitySnapshot,
} from '@/features/system-design/catalog/lib/componentConfig'
import type {
  DesignEdge,
  DesignNode,
  ExecutionMode,
} from '@/features/system-design/types'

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
  responseEdgeIds?: string[]
  responseReverseEdgeIds?: string[]
  nodeIds: string[]
  description: string
  stage?: 'init' | 'dns' | 'edge' | 'security' | 'gateway' | 'load_balance' | 'auth' | 'cache' | 'compute' | 'queue' | 'database' | 'response'
  packetKind?: PacketKind
  durationMs?: number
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

interface ServiceResponseResult {
  nodeId: string
  name: string
  status: number
  body: string
  executionMode?: ExecutionMode
}

const LOAD_BALANCER_TYPES = new Set([
  'load_balancer',
  'aws_alb',
  'kubernetes',
  'aws_eks',
  'service_mesh',
])

const CACHE_TYPES = new Set(['cache', 'aws_elasticache'])

function stableHash(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function splitResponseIntoChunks(body: string): string[] {
  const characters = Array.from(body || ' ')
  const chunkSize = Math.ceil(characters.length / 3)
  const chunks: string[] = []
  for (let offset = 0; offset < characters.length; offset += chunkSize) {
    chunks.push(characters.slice(offset, offset + chunkSize).join(''))
  }
  return chunks
}

function serializeServiceResponses(responses: readonly ServiceResponseResult[]): string {
  return JSON.stringify({
    services: responses.map((response) => ({
      service: response.name,
      status: response.status,
      body:
        response.body.length > 500
          ? `${response.body.slice(0, 500)}…`
          : response.body,
      ...(response.body.length > 500 ? { truncated: true } : {}),
    })),
  })
}

function combinedResponseStatus(responses: readonly ServiceResponseResult[]): number {
  return responses.find((response) => response.status >= 400)?.status ?? 200
}

export function advanceClientRequestSequence(nodes: DesignNode[]): DesignNode[] {
  return nodes.map((node) =>
    node.type === 'client'
      ? {
          ...node,
          config: {
            ...(node.config ?? {}),
            requestSequence: (node.config?.requestSequence ?? 0) + 1,
          },
        }
      : node,
  )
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
        'Add a Client Device and connect it to an entry point. Normal responses will return over the request path; explicit return links are only needed for unsolicited push.',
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
  const clientIds = new Set(clients.map((c) => c.id))
  const primaryClient = clients[0]
  const clientRuntime = primaryClient
    ? resolveNodeConfig(primaryClient)
    : undefined
  const interactionMode = clientRuntime?.interactionMode ?? 'http'
  const interactionTarget = clientRuntime?.interactionTarget?.trim() ?? ''
  const interactionPayload =
    interactionMode === 'http'
      ? clientRuntime?.requestBody?.trim() ?? ''
      : clientRuntime?.interactionPayload?.trim() ?? ''
  const tenantId = clientRuntime?.tenantId?.trim() ?? ''
  const httpMethod =
    interactionMode === 'http' ? clientRuntime?.httpMethod ?? 'GET' : 'POST'
  const requestUrl = clientRuntime?.requestUrl ?? 'http://api.local/'
  const clientIpAddress = clientRuntime?.clientIpAddress ?? '203.0.113.10'
  const interactionWorkLabel =
    interactionMode === 'chat_message'
      ? 'chat message'
      : interactionMode === 'publish_event'
        ? 'event'
        : 'request'
  const interactionDestination =
    interactionTarget ||
    (interactionMode === 'chat_message'
      ? '#general'
      : interactionMode === 'publish_event'
        ? 'default topic'
        : '')
  const interactionDescription =
    interactionMode === 'http'
      ? `${httpMethod}`
      : interactionMode === 'chat_message'
        ? 'chat message'
        : 'event'
  const payloadDescription = interactionPayload
    ? ` with payload ${interactionPayload.slice(0, 100)}`
    : ''
  let requestPath = '/'
  try {
    const parsedRequestUrl = new URL(requestUrl)
    requestPath = `${parsedRequestUrl.pathname}${parsedRequestUrl.search}`
  } catch {
    requestPath = requestUrl
  }
  if (interactionMode === 'chat_message') requestPath = '/messages'
  if (interactionMode === 'publish_event') requestPath = '/events'
  const roots =
    clients.length > 0
      ? clients
      : nodes.filter((n) => (incomingCount.get(n.id) ?? 0) === 0)
  const startNodes = roots.length > 0 ? roots : [nodes[0]]

  const steps: SimulationStep[] = []
  const visitedNodes = new Set<string>(startNodes.map((n) => n.id))
  const visitedEdges = new Set<string>()
  const requestEdges: DesignEdge[] = []
  const serviceResponsesById = new Map<string, ServiceResponseResult>()
  const asyncQueueRootIds = new Set<string>()
  const pendingPushEdges: DesignEdge[] = []
  const failedClientIds = new Set<string>()
  const failedNodeIds = new Set<string>()
  const dnsProxyEdgeIds = new Set<string>()
  const routeDescriptions = new Map<string, string>()
  let requestStatus = 200
  let requestResponseBody =
    interactionMode === 'http'
      ? '{"ok":true}'
      : JSON.stringify({
          accepted: true,
          type: interactionWorkLabel,
          target: interactionDestination,
          ...(tenantId ? { tenantId } : {}),
        })
  let runtimeFailure: string | null = null
  const clientOffline = clients.some(
    (client) => !resolveNodeConfig(client).enabled,
  )
  if (clientOffline) {
    requestStatus = 503
    requestResponseBody = '{"error":"Client offline"}'
    runtimeFailure = 'The client is offline and cannot send the request.'
    clients
      .filter((client) => !resolveNodeConfig(client).enabled)
      .forEach((client) => failedClientIds.add(client.id))
  }

  steps.push({
    index: 0,
    edgeIds: [],
    nodeIds: startNodes.map((n) => n.id),
    stage: 'init',
    packetKind:
      clientOffline
        ? 'failed'
        : interactionMode === 'http'
          ? 'request'
          : 'write',
    durationMs: 900,
    description: clientOffline
      ? runtimeFailure ?? 'Client offline.'
      : `${startNodes.map((n) => n.name).join(', ')} sends ${interactionDescription}${interactionMode === 'http' ? ` ${requestPath}` : ` to ${interactionDestination}`}${payloadDescription}${tenantId ? ` for tenant ${tenantId}` : ''} (${trafficRps.toLocaleString()} req/s).`,
  })

  const stagePriority = (node: DesignNode): number => {
    if (node.type === 'dns' || node.type === 'aws_route53') return 100
    if (node.type === 'cdn' || node.type === 'aws_cloudfront' || node.type === 'blob_cdn_origin' || node.type === 'cdn_edge_worker') return 95
    if (node.type === 'firewall' || node.type === 'aws_waf') return 90
    if (node.type === 'api_gateway' || node.type === 'aws_api_gateway' || node.type === 'graphql_api' || node.type === 'grpc_gateway' || node.type === 'llm_gateway' || node.type === 'nginx_ingress' || node.type === 'reverse_proxy') return 85
    if (node.type === 'load_balancer' || node.type === 'aws_alb' || node.type === 'kubernetes' || node.type === 'aws_eks' || node.type === 'service_mesh') return 80
    if (node.type === 'auth' || node.type === 'aws_cognito' || node.type === 'rate_limiter' || node.type === 'circuit_breaker') return 75
    if (node.type === 'cache' || node.type === 'aws_elasticache') return 70
    if (node.type === 'search' || node.type === 'rag_indexer' || node.type === 'vector_db') return 68
    if (node.type === 'queue' || node.type === 'aws_sqs_sns' || node.type === 'kafka_broker' || node.type === 'rabbitmq_broker' || node.type === 'event_stream') return 60
    if (node.type === 'worker' || node.type === 'etl_pipeline' || node.type === 'temporal_workflow' || node.type === 'cron') return 55
    if (getComponentArchetype(node.type) === 'database') return 50
    if (getComponentArchetype(node.type) === 'compute') return 65
    return 40
  }

  const stageForNode = (node: DesignNode): NonNullable<SimulationStep['stage']> => {
    if (node.type === 'dns' || node.type === 'aws_route53') return 'dns'
    if (node.type === 'cdn' || node.type === 'aws_cloudfront' || node.type === 'blob_cdn_origin' || node.type === 'cdn_edge_worker') return 'edge'
    if (node.type === 'firewall' || node.type === 'aws_waf') return 'security'
    if (node.type === 'api_gateway' || node.type === 'aws_api_gateway' || node.type === 'graphql_api' || node.type === 'grpc_gateway' || node.type === 'llm_gateway' || node.type === 'nginx_ingress' || node.type === 'reverse_proxy') return 'gateway'
    if (node.type === 'load_balancer' || node.type === 'aws_alb' || node.type === 'kubernetes' || node.type === 'aws_eks' || node.type === 'service_mesh') return 'load_balance'
    if (node.type === 'auth' || node.type === 'aws_cognito' || node.type === 'rate_limiter' || node.type === 'circuit_breaker') return 'auth'
    if (node.type === 'cache' || node.type === 'aws_elasticache') return 'cache'
    if (getComponentArchetype(node.type) === 'queue') return 'queue'
    if (getComponentArchetype(node.type) === 'database') return 'database'
    return 'compute'
  }

  const descriptionForNode = (edge: DesignEdge, target: DesignNode): {
    description: string
    packetKind: PacketKind
  } => {
    const label = (edge.label ?? '').toLowerCase()
    const stage = stageForNode(target)
    const isWriteRequest = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(httpMethod)
    let packetKind: PacketKind =
      isWriteRequest || /post|put|patch|write|insert|update|delete/.test(label)
        ? 'write'
        : /query|select|cache|read|get/.test(label)
          ? 'pull_query'
          : 'request'

    switch (stage) {
      case 'dns':
        return {
          description: `DNS resolves ${target.name} to an available server IP.`,
          packetKind: 'request',
        }
      case 'edge':
        return {
          description: `${target.name} checks the edge cache; a hit can return directly, while a miss continues upstream.`,
          packetKind: 'request',
        }
      case 'security':
        return {
          description: `${target.name} applies network security and traffic filtering before forwarding the request.`,
          packetKind: 'request',
        }
      case 'gateway': {
        const config = resolveNodeConfig(target)
        return {
          description: `${target.name} authenticates and dispatches ${interactionDescription}${interactionMode === 'http' ? ` ${requestPath}` : ` to ${interactionDestination}`}${tenantId ? ` for tenant ${tenantId}` : ''} with ${config.tlsTermination ?? 'configured'} TLS handling${config.compressionEnabled ? ' and compression' : ''}.`,
          packetKind: 'request',
        }
      }
      case 'load_balance':
        return {
          description: `${target.name} applies its routing policy and selects a healthy compute instance.`,
          packetKind: 'request',
        }
      case 'auth':
        if (target.type === 'rate_limiter') {
          const config = resolveNodeConfig(target)
          return {
            description: `${target.name} checks the ${config.rateLimitAlgorithm ?? 'token_bucket'} quota for ${trafficRps.toLocaleString()} req/s and forwards requests within the configured allowance.`,
            packetKind: 'request',
          }
        }
        return {
          description: `${target.name} authorizes the request and enforces configured limits.`,
          packetKind: 'request',
        }
      case 'cache':
        return {
          description: `${target.name} checks cached data; cache hits avoid the database, misses continue to storage.`,
          packetKind: 'pull_query',
        }
      case 'queue': {
        const config = resolveNodeConfig(target)
        return {
          description: `${target.name} accepts the ${interactionWorkLabel} using ${config.deliveryMode ?? 'concurrent_batch'} delivery across ${config.partitionCount ?? config.instances} partition(s), batch size ${config.batchSize ?? 1}${tenantId ? `, keyed to tenant ${tenantId}` : ''}.`,
          packetKind: 'async_job',
        }
      }
      case 'database': {
        const config = resolveNodeConfig(target)
        const isolationMode = config.tenantIsolationMode ?? 'none'
        const isolationDescription =
          isolationMode === 'shared_rows'
            ? `row-level tenant_id isolation for tenant ${tenantId}`
            : isolationMode === 'schema_per_tenant'
              ? `schema routing for tenant ${tenantId}`
              : isolationMode === 'database_per_tenant'
                ? `database routing for tenant ${tenantId}`
                : ''
        const tenantShard =
          tenantId &&
          config.replicationMode === 'sharded_cluster' &&
          config.shardKeyStrategy === 'hash_mod'
            ? `, routed to shard ${(stableHash(tenantId) % (config.shardCount ?? 4)) + 1}/${config.shardCount ?? 4} by tenant_id`
            : ''
        const topology =
          config.replicationMode === 'sharded_cluster'
            ? `${config.shardCount ?? 4} ${config.shardKeyStrategy ?? 'consistent_hash'} shards`
            : config.replicationMode === 'primary_read_replica'
              ? `primary with ${config.instances} read replica(s)`
              : config.replicationMode ?? 'single_primary'
        return {
          description: `${target.name} routes this ${packetKind === 'write' ? 'write to the primary' : 'read operation'} through its ${topology} using ${config.consistencyMode ?? 'strong_acid'} consistency${isolationDescription ? ` with ${isolationDescription}` : ''}${tenantShard}.`,
          packetKind:
            packetKind === 'write' ? 'write' : 'pull_query',
        }
      }
      default:
        return {
          description: `${target.name} processes ${interactionMode === 'http' ? `${httpMethod} ${requestPath}` : `${interactionWorkLabel} to ${interactionDestination}`}${tenantId ? ` for tenant ${tenantId}` : ''}${payloadDescription} and prepares the next response or downstream call.`,
          packetKind,
        }
    }
  }

  const rejectAtNode = (
    edge: DesignEdge,
    target: DesignNode,
    stage: NonNullable<SimulationStep['stage']>,
    status: number,
    reason: string,
    body: string,
  ) => {
    requestStatus = status
    requestResponseBody = body
    runtimeFailure = reason
    serviceResponsesById.set(target.id, {
      nodeId: target.id,
      name: target.name,
      status,
      body,
      executionMode: resolveNodeConfig(target).executionMode,
    })
    failedNodeIds.add(target.id)
    steps.push({
      index: steps.length,
      edgeIds: [edge.id],
      nodeIds: [edge.from, edge.to],
      stage,
      packetKind: 'failed',
      durationMs: resolveNodeConfig(target).processingDelayMs ?? 1,
      description: reason,
    })
    hop += 1
  }

  let frontier = startNodes.map((n) => n.id)
  let hop = 1

  while (frontier.length > 0 && hop <= 24) {
    const nextFrontier: string[] = []
    let addedStep = false

    for (const fromId of frontier) {
      if (failedClientIds.has(fromId) || failedNodeIds.has(fromId)) continue
      let orderedEdges = (outgoing.get(fromId) ?? [])
        .filter((edge) => !visitedEdges.has(edge.id))
        .sort((a, b) => {
          const nodeA = nodeById.get(a.to)
          const nodeB = nodeById.get(b.to)
          return (stagePriority(nodeB ?? nodes[0]) - stagePriority(nodeA ?? nodes[0]))
        })

      const sourceNode = nodeById.get(fromId)
      if (sourceNode && LOAD_BALANCER_TYPES.has(sourceNode.type) && orderedEdges.length > 1) {
        const sourceConfig = resolveNodeConfig(sourceNode)
        const candidates = orderedEdges.filter((edge) => {
          const backend = nodeById.get(edge.to)
          return (
            backend &&
            resolveNodeConfig(backend).enabled &&
            computeNodeCapabilities(backend, trafficRps).effectiveCapacityRps >= trafficRps
          )
        })
        const available = candidates.length > 0 ? candidates : orderedEdges
        const algorithm = sourceConfig.routingAlgorithm ?? 'round_robin'
        const requestSeed = `${clientIpAddress}:${httpMethod}:${requestPath}:${trafficRps}`
        let selectedEdge: DesignEdge

        if (algorithm === 'least_connections') {
          selectedEdge = [...available].sort((a, b) => {
            const nodeA = nodeById.get(a.to)
            const nodeB = nodeById.get(b.to)
            if (!nodeA || !nodeB) return 0
            const connectionsA = computeNodeCapabilities(nodeA, trafficRps).estimatedActiveConns
            const connectionsB = computeNodeCapabilities(nodeB, trafficRps).estimatedActiveConns
            return connectionsA - connectionsB || a.id.localeCompare(b.id)
          })[0]
        } else if (algorithm === 'weighted') {
          const weights = available.map((edge) =>
            Math.max(1, resolveNodeConfig(nodeById.get(edge.to) ?? sourceNode).routingWeight ?? 1),
          )
          const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
          let selectedWeight =
            (stableHash(requestSeed) + (clientRuntime?.requestSequence ?? 0)) % totalWeight
          let selectedIndex = 0
          for (let index = 0; index < weights.length; index += 1) {
            selectedWeight -= weights[index]
            if (selectedWeight < 0) {
              selectedIndex = index
              break
            }
          }
          selectedEdge = available[selectedIndex]
        } else {
          const selectedIndex =
            algorithm === 'ip_hash'
              ? stableHash(clientIpAddress) % available.length
              : algorithm === 'round_robin'
                ? (clientRuntime?.requestSequence ?? 0) % available.length
                : stableHash(requestSeed) % available.length
          selectedEdge = available[selectedIndex]
        }

        if (selectedEdge) {
          const selectedBackend = nodeById.get(selectedEdge.to)
          const targetWeight = Math.max(
            1,
            resolveNodeConfig(selectedBackend ?? sourceNode).routingWeight ?? 1,
          )
          routeDescriptions.set(
            selectedEdge.id,
            `${sourceNode.name} selected ${selectedBackend?.name ?? 'a backend'} using ${algorithm.replace('_', ' ')}${algorithm === 'weighted' ? ` (target weight ${targetWeight})` : ''}.`,
          )
          orderedEdges = [selectedEdge]
        }
      }

      for (const edge of orderedEdges) {
        if (failedClientIds.has(fromId) || failedNodeIds.has(fromId)) continue
        visitedEdges.add(edge.id)
        addedStep = true
        const target = nodeById.get(edge.to)
        if (!target) continue
        if (
          target.type === 'client' &&
          /websocket|wss|push|notification|live update|sse/i.test(edge.label)
        ) {
          pendingPushEdges.push(edge)
          continue
        }
        const isAsyncEnqueue = getComponentArchetype(target.type) === 'queue'
        if (!isAsyncEnqueue) requestEdges.push(edge)

        if (target.type === 'dns' || target.type === 'aws_route53') {
            const dnsConfig = resolveNodeConfig(target)
            const clientConfig = resolveNodeConfig(nodeById.get(edge.from) ?? primaryClient ?? target)
            const hostname = (() => {
              try {
                return new URL(clientConfig.requestUrl ?? requestUrl).hostname.toLowerCase()
              } catch {
                return ''
              }
            })()
            const record = (dnsConfig.dnsRecords ?? '')
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line) => {
                const separator = line.indexOf('=')
                if (separator < 0) return null
                return {
                  hostname: line.slice(0, separator).trim().toLowerCase(),
                  ipAddress: line.slice(separator + 1).trim(),
                }
              })
              .find((entry) => entry?.hostname === hostname)
            const resolvedServer = record
              ? nodes.find(
                  (candidate) =>
                    candidate.id !== target.id &&
                    candidate.type !== 'client' &&
                    candidate.type !== 'dns' &&
                    candidate.type !== 'aws_route53' &&
                    resolveNodeConfig(candidate).ipAddress === record.ipAddress,
                )
              : undefined
            const routeStarts = [
              ...(outgoing.get(edge.from) ?? [])
                .filter((requestEdge) => {
                  const nextNode = nodeById.get(requestEdge.to)
                  return (
                    nextNode &&
                    nextNode.type !== 'dns' &&
                    nextNode.type !== 'aws_route53'
                  )
                })
                .map((requestEdge) => requestEdge.to),
              ...(outgoing.get(target.id) ?? []).map(
                (requestEdge) => requestEdge.to,
              ),
            ]
            const routeVisited = new Set<string>()
            const routeQueue = [...routeStarts]
            while (routeQueue.length > 0) {
              const routeNodeId = routeQueue.shift()
              if (!routeNodeId || routeVisited.has(routeNodeId)) continue
              routeVisited.add(routeNodeId)
              for (const routeEdge of outgoing.get(routeNodeId) ?? []) {
                const routeNode = nodeById.get(routeEdge.to)
                if (!routeNode || routeNode.type === 'dns' || routeNode.type === 'aws_route53') continue
                if (!routeVisited.has(routeNode.id)) routeQueue.push(routeNode.id)
              }
            }
            const dnsError = !dnsConfig.enabled
              ? `${target.name} is offline.`
              : !hostname
              ? `The client URL "${clientConfig.requestUrl ?? requestUrl}" is invalid.`
              : !record
                ? `DNS has no A record for ${hostname}.`
                : !resolvedServer
                  ? `${hostname} resolves to ${record.ipAddress}, but no component is registered at that IP.`
                  : !resolveNodeConfig(resolvedServer).enabled
                    ? `${hostname} resolves to ${record.ipAddress}, but ${resolvedServer.name} is offline.`
                    : !routeVisited.has(resolvedServer.id)
                      ? `${hostname} resolves to ${record.ipAddress} (${resolvedServer.name}), but the server is not reachable through the connected request path.`
                    : null

            steps.push({
              index: steps.length,
              edgeIds: [edge.id],
              nodeIds: [edge.from, edge.to],
              stage: 'dns',
              packetKind: dnsError ? 'failed' : 'request',
              durationMs: dnsConfig.processingDelayMs ?? 2,
              description: dnsError
                ? `${target.name} lookup failed: ${dnsError}`
                : `${target.name} resolves ${hostname} to ${record?.ipAddress}; the client can now contact ${resolvedServer?.name}.`,
            })
            hop += 1

            if (dnsError) {
              failedClientIds.add(edge.from)
              requestStatus = 502
              requestResponseBody = JSON.stringify({ error: 'DNS resolution failed', detail: dnsError })
              runtimeFailure = dnsError
              continue
            }

            steps.push({
              index: steps.length,
              edgeIds: [edge.id],
              responseEdgeIds: [edge.id],
              responseReverseEdgeIds: [edge.id],
              nodeIds: [edge.to, edge.from],
              stage: 'dns',
              packetKind: 'response',
              durationMs: 650,
              description: `${target.name} returns ${record?.ipAddress} to the client. HTTP ${httpMethod} ${requestPath} may proceed.`,
            })

            const hasDirectEndpoint = (outgoing.get(edge.from) ?? []).some(
              (requestEdge) => {
                const nextNode = nodeById.get(requestEdge.to)
                return (
                  nextNode &&
                  nextNode.type !== 'dns' &&
                  nextNode.type !== 'aws_route53'
                )
              },
            )
            if (!hasDirectEndpoint && (outgoing.get(target.id)?.length ?? 0) > 0) {
              nextFrontier.push(target.id)
              dnsProxyEdgeIds.add(edge.id)
            }
            continue
          }

        const stage = stageForNode(target)
        const targetConfig = resolveNodeConfig(target)
        if (!targetConfig.enabled) {
          rejectAtNode(
            edge,
            target,
            stage,
            503,
            `${target.name} is offline and rejected the request.`,
            JSON.stringify({ error: 'Service unavailable', component: target.name }),
          )
          continue
        }
        if (
          getComponentArchetype(target.type) === 'database' &&
          targetConfig.tenantIsolationMode !== undefined &&
          targetConfig.tenantIsolationMode !== 'none' &&
          !tenantId
        ) {
          rejectAtNode(
            edge,
            target,
            stageForNode(target),
            400,
            `${target.name} requires a tenant ID because tenant isolation is enabled.`,
            JSON.stringify({ error: 'Tenant ID required' }),
          )
          continue
        }

        const blockedPath = (targetConfig.blockedPaths ?? '')
          .split(/\r?\n/)
          .map((path) => path.trim())
          .filter(Boolean)
          .find((path) => requestPath.split('?')[0].startsWith(path))
        if ((target.type === 'firewall' || target.type === 'aws_waf') && blockedPath) {
          rejectAtNode(
            edge,
            target,
            stage,
            403,
            `${target.name} blocked ${requestPath} because it matches denied path "${blockedPath}".`,
            JSON.stringify({ error: 'Forbidden', path: requestPath }),
          )
          continue
        }

        const targetCapabilities = computeNodeCapabilities(target, trafficRps)
        const isRateLimiter = target.type === 'rate_limiter'
        const isApiGateway = target.type === 'api_gateway' || target.type === 'aws_api_gateway'
        const rateLimit = targetConfig.rateLimitRps
        let rateLimitBurstCapacity = 0
        if ((isRateLimiter || isApiGateway) && rateLimit !== undefined) {
          rateLimitBurstCapacity =
            isRateLimiter && targetConfig.rateLimitAlgorithm === 'token_bucket'
              ? (targetConfig.rateLimitBurst ?? 0) * targetCapabilities.activeInstances
              : 0
          const allowedRps = rateLimit * targetCapabilities.activeInstances + rateLimitBurstCapacity
          if (trafficRps > allowedRps) {
            rejectAtNode(
              edge,
              target,
              stage,
              429,
              `${target.name} rejected ${trafficRps.toLocaleString()} req/s: configured ${targetConfig.rateLimitAlgorithm ?? 'steady-window'} quota is ${allowedRps.toLocaleString()} req/s including burst.`,
              JSON.stringify({ error: 'Too Many Requests', limit: allowedRps }),
            )
            continue
          }
        }

        const isQueue = getComponentArchetype(target.type) === 'queue'
        let queueBackpressureDescription: string | null = null
        if (isQueue && trafficRps > targetCapabilities.effectiveCapacityRps) {
          const backlog = Math.ceil(trafficRps - targetCapabilities.effectiveCapacityRps)
          const maxQueueDepth = targetConfig.maxQueueDepth ?? 25000
          if (backlog > maxQueueDepth && targetConfig.backpressurePolicy !== 'block_producer') {
            const status = targetConfig.backpressurePolicy === 'shed_429' ? 429 : 503
            rejectAtNode(
              edge,
              target,
              stage,
              status,
              `${target.name} reached its ${maxQueueDepth.toLocaleString()}-message buffer limit and applied ${targetConfig.backpressurePolicy === 'shed_429' ? 'load shedding' : 'tail drop'}.`,
              JSON.stringify({ error: 'Queue capacity exceeded', backlog, maxQueueDepth }),
            )
            continue
          }
          queueBackpressureDescription =
            targetConfig.backpressurePolicy === 'block_producer'
              ? `${target.name} is backpressuring the producer; estimated backlog is ${backlog.toLocaleString()} messages.`
              : `${target.name} buffers an estimated ${backlog.toLocaleString()} messages while consumers drain at ${targetCapabilities.effectiveCapacityRps.toLocaleString()} req/s.`
        } else if (
          !isQueue &&
          targetCapabilities.effectiveCapacityRps + rateLimitBurstCapacity < trafficRps
        ) {
          rejectAtNode(
            edge,
            target,
            stage,
            503,
            `${target.name} is overloaded: incoming ${trafficRps.toLocaleString()} req/s exceeds its ${targetCapabilities.effectiveCapacityRps.toLocaleString()} req/s capacity.`,
            JSON.stringify({ error: 'Service overloaded', capacityRps: targetCapabilities.effectiveCapacityRps }),
          )
          continue
        }

        const isCache = CACHE_TYPES.has(target.type)
        const cacheMode = targetConfig.cacheMode ?? 'probabilistic'
        const cacheRoll =
          stableHash(`${target.id}:${tenantId}:${httpMethod}:${requestPath}`) % 100
        const cacheHit =
          isCache &&
          httpMethod === 'GET' &&
          (cacheMode === 'always_hit' ||
            (cacheMode === 'probabilistic' &&
              cacheRoll < (targetConfig.cacheHitTargetPct ?? 82)))
        const firstVisit = !visitedNodes.has(edge.to)
        if (firstVisit) visitedNodes.add(edge.to)
        if (isAsyncEnqueue) {
          asyncQueueRootIds.add(edge.to)
        } else if (firstVisit && !cacheHit) {
          nextFrontier.push(edge.to)
        }

        const detail = descriptionForNode(edge, target)
        if (isCache) {
          detail.description = cacheHit
            ? `${target.name} cache hit for ${requestPath}; returns the cached value without contacting downstream storage.`
            : `${target.name} cache miss for ${requestPath}; forwards the request to its configured origin.`
        }
        const selectedRoute = routeDescriptions.get(edge.id)
        if (selectedRoute) detail.description = `${selectedRoute} ${detail.description}`
        if (queueBackpressureDescription) {
          detail.description = `${detail.description} ${queueBackpressureDescription}`
        }

        if (cacheHit) {
          requestStatus = targetConfig.responseStatus ?? 200
          requestResponseBody = targetConfig.responseBody ?? '{"cached":true}'
          serviceResponsesById.set(target.id, {
            nodeId: target.id,
            name: target.name,
            status: requestStatus,
            body: requestResponseBody,
            executionMode: targetConfig.executionMode,
          })
        } else if (
          target.type === 'service' ||
          getComponentArchetype(target.type) === 'compute' ||
          targetConfig.responseStatus !== undefined ||
          targetConfig.responseBody !== undefined
        ) {
          requestStatus = targetConfig.responseStatus ?? 200
          requestResponseBody =
            targetConfig.responseBody ??
            (interactionMode === 'http'
              ? '{"ok":true}'
              : JSON.stringify({
                  accepted: true,
                  type: interactionWorkLabel,
                  target: interactionDestination,
                  ...(tenantId ? { tenantId } : {}),
                }))
          serviceResponsesById.set(target.id, {
            nodeId: target.id,
            name: target.name,
            status: requestStatus,
            body: requestResponseBody,
            executionMode: targetConfig.executionMode,
          })
          if (requestStatus >= 400) {
            runtimeFailure = `${target.name} returned HTTP ${requestStatus}.`
          }
        }
        const durationMs = Math.min(
          1800,
          Math.max(650, (targetConfig.processingDelayMs ?? 40) + (targetConfig.networkLatencyMs ?? 20)),
        )

        steps.push({
          index: hop,
          edgeIds: [edge.id],
          nodeIds: [edge.from, edge.to],
          stage,
          packetKind: detail.packetKind,
          durationMs,
          description: detail.description,
        })
        hop += 1
      }
    }

    if (!addedStep) break
    frontier = nextFrontier
  }

  const terminalServiceResponses = [...serviceResponsesById.values()].filter(
    (response) =>
      !requestEdges.some(
        (edge) =>
          edge.from === response.nodeId && serviceResponsesById.has(edge.to),
      ),
  )
  if (terminalServiceResponses.length > 1) {
    requestStatus = combinedResponseStatus(terminalServiceResponses)
    requestResponseBody = serializeServiceResponses(terminalServiceResponses)
  }
  const isStreamingResponse = terminalServiceResponses.some(
    (response) => response.status < 400 && response.executionMode === 'streaming',
  )
  const streamChunks = isStreamingResponse
    ? splitResponseIntoChunks(requestResponseBody)
    : []
  const terminalResponsesById = new Map(
    terminalServiceResponses.map((response) => [response.nodeId, response]),
  )
  const requestEdgesBySource = new Map<string, DesignEdge[]>()
  for (const edge of requestEdges) {
    const sourceEdges = requestEdgesBySource.get(edge.from) ?? []
    sourceEdges.push(edge)
    requestEdgesBySource.set(edge.from, sourceEdges)
  }
  const getResponsesDownstream = (startNodeId: string): ServiceResponseResult[] => {
    const responses = new Map<string, ServiceResponseResult>()
    const visited = new Set<string>()
    const frontier = [startNodeId]
    while (frontier.length > 0) {
      const currentId = frontier.shift()
      if (!currentId || visited.has(currentId)) continue
      visited.add(currentId)
      const response = terminalResponsesById.get(currentId)
      if (response) {
        responses.set(response.nodeId, response)
        continue
      }
      for (const edge of requestEdgesBySource.get(currentId) ?? []) {
        frontier.push(edge.to)
      }
    }
    return [...responses.values()]
  }

  // Return one real hop at a time, from the final processing tier back to the client.
  if (clients.length > 0 && requestEdges.length > 0) {
    const responseEdges = [...requestEdges]
      .reverse()
      .filter((edge) => {
        const target = nodeById.get(edge.to)
        return (
          (target?.type !== 'dns' && target?.type !== 'aws_route53') ||
          dnsProxyEdgeIds.has(edge.id)
        )
      })
    responseEdges.forEach((edge) => {
      const responseFrom = nodeById.get(edge.to)
      const responseTo = nodeById.get(edge.from)
      if (!responseFrom || !responseTo) return
      const edgeResponses = getResponsesDownstream(edge.to)
      const edgeStatus =
        edgeResponses.length > 0
          ? combinedResponseStatus(edgeResponses)
          : requestStatus
      const edgeBody =
        edgeResponses.length > 1
          ? serializeServiceResponses(edgeResponses)
          : edgeResponses[0]?.body ?? requestResponseBody
      const edgeStreamSources = edgeResponses.filter(
        (response) => response.status < 400 && response.executionMode === 'streaming',
      )
      const edgeIsStreaming = edgeStreamSources.length > 0
      const edgeChunks = edgeIsStreaming ? splitResponseIntoChunks(edgeBody) : []

      if (edgeIsStreaming) {
        edgeChunks.forEach((chunk, chunkIndex) => {
          const chunkLabel = `chunk ${chunkIndex + 1}/${edgeChunks.length}`
          const streamSourceNames = edgeStreamSources
            .map((response) => response.name)
            .join(', ')
          const sourceDescription = edgeStreamSources.some(
            (response) => response.nodeId === responseFrom.id,
          )
            ? `${responseFrom.name} streams`
            : `${responseFrom.name} forwards a stream from ${streamSourceNames}`
          steps.push({
            index: steps.length,
            edgeIds: [edge.id],
            responseEdgeIds: [edge.id],
            responseReverseEdgeIds: [edge.id],
            nodeIds: [edge.to, edge.from],
            stage: 'response',
            packetKind: 'response',
            durationMs: 320,
            description: clientIds.has(responseTo.id)
              ? `${sourceDescription} ${chunkLabel} to ${responseTo.name}: ${JSON.stringify(chunk)}`
              : `${sourceDescription} ${chunkLabel} to ${responseTo.name}.`,
          })
        })
      } else {
        steps.push({
          index: steps.length,
          edgeIds: [edge.id],
          responseEdgeIds: [edge.id],
          responseReverseEdgeIds: [edge.id],
          nodeIds: [edge.to, edge.from],
          stage: 'response',
          packetKind: 'response',
          durationMs: 850,
          description: clientIds.has(responseTo.id)
            ? `${responseFrom.name} returns HTTP ${edgeStatus} to ${responseTo.name}: ${edgeBody}`
            : `${responseFrom.name} forwards the HTTP ${edgeStatus} response to ${responseTo.name}.`,
        })
      }
    })
  }

  for (const edge of pendingPushEdges) {
    const source = nodeById.get(edge.from)
    const target = nodeById.get(edge.to)
    if (!source || !target) continue
    steps.push({
      index: steps.length,
      edgeIds: [edge.id],
      nodeIds: [source.id, target.id],
      stage: 'response',
      packetKind: 'response',
      durationMs: 850,
      description: `${source.name} pushes an unsolicited update to ${target.name}.`,
    })
  }

  let asyncFrontier = [...asyncQueueRootIds]
  const asyncVisitedNodes = new Set<string>(asyncQueueRootIds)
  const asyncVisitedEdges = new Set<string>()
  let asyncHop = 0
  while (asyncFrontier.length > 0 && asyncHop < 24) {
    const nextAsyncFrontier: string[] = []
    for (const fromId of asyncFrontier) {
      const source = nodeById.get(fromId)
      if (!source) continue

      const asyncEdges = (outgoing.get(fromId) ?? [])
        .filter((edge) => !asyncVisitedEdges.has(edge.id))
        .sort((a, b) => {
          const nodeA = nodeById.get(a.to)
          const nodeB = nodeById.get(b.to)
          return stagePriority(nodeB ?? source) - stagePriority(nodeA ?? source)
        })

      for (const edge of asyncEdges) {
        asyncVisitedEdges.add(edge.id)
        const target = nodeById.get(edge.to)
        if (!target) continue

        const targetConfig = resolveNodeConfig(target)
        const targetCapabilities = computeNodeCapabilities(target, trafficRps)
        const targetIsQueue = getComponentArchetype(target.type) === 'queue'
        let failure: string | null = null
        if (!targetConfig.enabled) {
          failure = `${target.name} is offline; this asynchronous job cannot continue.`
        } else if (
          targetIsQueue &&
          trafficRps > targetCapabilities.effectiveCapacityRps
        ) {
          const backlog = Math.ceil(trafficRps - targetCapabilities.effectiveCapacityRps)
          const maxQueueDepth = targetConfig.maxQueueDepth ?? 25000
          if (backlog > maxQueueDepth && targetConfig.backpressurePolicy !== 'block_producer') {
            failure = `${target.name} reached its ${maxQueueDepth.toLocaleString()}-message buffer limit.`
          }
        } else if (
          !targetIsQueue &&
          targetCapabilities.effectiveCapacityRps < trafficRps
        ) {
          failure = `${target.name} is overloaded and cannot process the asynchronous job.`
        }

        const isPushToClient =
          target.type === 'client' &&
          /websocket|wss|push|notification|live update|sse/i.test(edge.label)
        const firstVisit = !asyncVisitedNodes.has(target.id)
        asyncVisitedNodes.add(target.id)
        steps.push({
          index: steps.length,
          edgeIds: [edge.id],
          nodeIds: [source.id, target.id],
          stage: failure ? stageForNode(target) : isPushToClient ? 'response' : stageForNode(target),
          packetKind: failure ? 'failed' : isPushToClient ? 'response' : 'async_job',
          durationMs: Math.min(
            1800,
            Math.max(650, (targetConfig.processingDelayMs ?? 40) + (targetConfig.networkLatencyMs ?? 20)),
          ),
          description:
            failure ??
            (isPushToClient
              ? `${source.name} pushes an unsolicited update to ${target.name}.`
              : target.type === 'worker'
                ? `${target.name} consumes the asynchronous ${interactionWorkLabel} from ${source.name} and processes it.`
                : `${source.name} delivers the asynchronous ${interactionWorkLabel} to ${target.name}${tenantId ? ` for tenant ${tenantId}` : ''}.`),
        })
        if (firstVisit && !failure && target.type !== 'client') {
          nextAsyncFrontier.push(target.id)
        }
      }
    }
    asyncFrontier = nextAsyncFrontier
    asyncHop += 1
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
      const hasOutgoing = (outgoing.get(node.id)?.length ?? 0) > 0
      if (!hasOutgoing) {
        health = 'warn'
        reason = 'Client has no outbound request connection, so traffic cannot enter the architecture.'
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

  const explicitClientReturnEdges = edges.filter(
    (edge) =>
      (clientIds.has(edge.to) || (edge.bidirectional && clientIds.has(edge.from))) &&
      nodeById.has(edge.from) &&
      nodeById.has(edge.to),
  )
  const clientRequestEdges = requestEdges.filter((edge) =>
    clientIds.has(edge.from),
  )
  const clientReturnEdges = [
    ...explicitClientReturnEdges,
    ...clientRequestEdges.filter(
      (requestEdge) =>
        !explicitClientReturnEdges.some((returnEdge) => returnEdge.id === requestEdge.id),
    ),
  ]
  const hasClientReturnPath =
    clients.length === 0
      ? edges.length > 0
      : explicitClientReturnEdges.length > 0 || clientRequestEdges.length > 0
  const hasClientOutboundPath = clients.some((client) =>
    (outgoing.get(client.id) ?? []).some((edge) => nodeById.has(edge.to)),
  )

  const returnChannels = clientReturnEdges
    .map((e) => {
      const fromName =
        clientIds.has(e.from)
          ? (nodeById.get(e.to)?.name ?? 'Backend')
          : (nodeById.get(e.from)?.name ?? 'Backend')
      const edgeLabel = e.label?.trim() || 'Response'
      return interactionMode === 'http' ||
        /websocket|wss|stream|sse|push|notify/i.test(edgeLabel)
        ? `${fromName} (${edgeLabel})`
        : fromName
    })
    .slice(0, 3)

  let clientDeviceOutput = ''
  if (clients.length === 0) {
    clientDeviceOutput =
      'No Client Device node on the canvas — add one and connect it to an entry point to observe request and response flow.'
  } else if (runtimeFailure) {
    const operationName =
      interactionWorkLabel === 'chat message'
        ? 'Chat message'
        : interactionWorkLabel === 'event'
          ? 'Event'
          : 'Request'
    clientDeviceOutput = `${operationName} failed with HTTP ${requestStatus}: ${runtimeFailure} Response body: ${requestResponseBody}`
  } else if (edges.length === 0) {
    clientDeviceOutput =
      'Client Device is unconnected — connect it to DNS, an edge service, or an API entry point. Normal responses return over the request path.'
  } else if (interactionMode !== 'http' && !hasClientOutboundPath) {
    clientDeviceOutput = `No path leaves the Client Device yet. Connect it to an entry point to send this ${interactionWorkLabel}.`
  } else if (!hasClientReturnPath) {
    clientDeviceOutput =
      'No request path leaves the Client Device yet. Connect it to DNS, an edge service, or an API entry point to start the request flow.'
  } else if (bottleneckCount > 0) {
    clientDeviceOutput = `Degraded response via ${returnChannels.join(', ')}: device sees intermittent HTTP 503 / timeout spikes (p95 ${p95LatencyMs}ms, goodput ${effectiveThroughputRps.toLocaleString()}/${trafficRps.toLocaleString()} rps) until overloaded tiers are scaled.`
  } else if (isStreamingResponse) {
    const streamSources = terminalServiceResponses
      .filter((response) => response.executionMode === 'streaming')
      .map((response) => response.name)
    clientDeviceOutput = `Streaming HTTP ${requestStatus} response from ${streamSources.join(', ')} via ${returnChannels.join(', ')}: ${streamChunks.length} chunks are delivered over the response path at ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95).`
  } else if (
    clientReturnEdges.some((e) =>
      /wss|websocket|ws|stream|sse|token|live|push|notify/.test(e.label.toLowerCase()),
    )
  ) {
    clientDeviceOutput = `Live output via ${returnChannels.join(', ')}: client device receives real-time pushed events / streamed updates at ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95)${hasCache || hasCdn ? ` with ${cacheHitRatePct}% edge/cache offload` : ''}.`
  } else if (interactionMode !== 'http') {
    clientDeviceOutput = `${interactionWorkLabel === 'chat message' ? 'Chat message' : 'Event'} accepted for ${interactionDestination}${tenantId ? ` (tenant ${tenantId})` : ''}; it traverses the connected architecture at ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95).${hasClientReturnPath ? ` Response path: ${returnChannels.join(', ')}.` : ' No response channel is configured; asynchronous processing still runs.'}`
  } else {
    clientDeviceOutput = `Healthy response via ${returnChannels.join(', ')}: HTTP ${requestStatus} ${requestResponseBody} travels back over the request connection in ~${estimatedLatencyMs}ms p50 (${p95LatencyMs}ms p95)${hasCache || hasCdn ? `, ${cacheHitRatePct}% served fast from cache/CDN` : ''}.`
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
