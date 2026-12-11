export type ModuleType =
  | 'client'
  | 'dns'
  | 'cdn'
  | 'firewall'
  | 'reverse_proxy'
  | 'load_balancer'
  | 'api_gateway'
  | 'auth'
  | 'graphql_api'
  | 'service'
  | 'service_mesh'
  | 'websocket'
  | 'worker'
  | 'cache'
  | 'queue'
  | 'event_stream'
  | 'search'
  | 'payment_gateway'
  | 'notifications'
  | 'database'
  | 'postgres_sql'
  | 'mongodb_nosql'
  | 'timeseries_db'
  | 'graph_db'
  | 'vector_db'
  | 'data_warehouse'
  | 'object_storage'
  | 'secrets_vault'
  | 'feature_flags'
  | 'audit_log'
  | 'monitoring'
  | 'aws_lambda'
  | 'aws_ec2'
  | 'aws_ecs'
  | 'aws_eks'
  | 'aws_s3'
  | 'aws_rds'
  | 'aws_dynamodb'
  | 'aws_redshift'
  | 'aws_elasticache'
  | 'aws_sqs_sns'
  | 'aws_kinesis'
  | 'aws_eventbridge'
  | 'aws_step_functions'
  | 'aws_api_gateway'
  | 'aws_alb'
  | 'aws_route53'
  | 'aws_cognito'
  | 'aws_waf'
  | 'aws_secrets_manager'
  | 'aws_cloudwatch'
  | 'aws_cloudfront'
  | 'aws_vpc'
  | 'rate_limiter'
  | 'cdc_connector'
  | 'distributed_lock'
  | 'dlq'
  | 'etl_pipeline'
  | 'kafka_broker'
  | 'rabbitmq_broker'
  | 'grpc_gateway'
  | 'circuit_breaker'
  | 'cdn_edge_worker'
  | 'blob_cdn_origin'
  | 'prometheus_grafana'
  | 'opentelemetry_collector'
  | 'nginx_ingress'
  | 'llm_gateway'
  | 'rag_indexer'
  | 'docker'
  | 'kubernetes'
  | 'terraform'
  | 'cicd'
  | 'n8n'
  | 'zapier_make'
  | 'airflow_etl'
  | 'temporal_workflow'
  | 'rpa_bot'
  | 'webhook'
  | 'cron'
  | 'ai_agent'

export type DesignDetailLevel = 'low' | 'mid' | 'high'

export type GroupColorId = 'indigo' | 'emerald' | 'sky' | 'amber' | 'rose' | 'slate'

export interface GroupBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface DesignGroup {
  id: string
  name: string
  color: GroupColorId
  nodeIds: string[]
  bounds?: GroupBounds
}

export type DeliveryMode =
  | 'fifo_one_by_one'
  | 'concurrent_batch'
  | 'pub_sub_fanout'
  | 'priority_queue'

export type QueueBacking =
  | 'in_memory'
  | 'disk_wal'
  | 'managed_sqs'
  | 'partitioned_log'

export type CacheEvictionPolicy = 'lru' | 'lfu' | 'ttl_only'

export type RoutingAlgorithm = 'round_robin' | 'least_connections' | 'ip_hash' | 'weighted'

export type ReplicationMode =
  | 'single_primary'
  | 'primary_read_replica'
  | 'multi_az_sync'
  | 'sharded_cluster'

export type ConsistencyMode = 'strong_acid' | 'read_committed' | 'eventual'

export type ExecutionMode = 'sync_blocking' | 'async_non_blocking' | 'streaming'

export type ShardKeyStrategy =
  | 'consistent_hash'
  | 'hash_mod'
  | 'range_partition'
  | 'geo_partition'

export type IndexingStrategy =
  | 'btree_standard'
  | 'covering_composite'
  | 'partitioned_index'
  | 'minimal_writes'

export type CacheWriteStrategy =
  | 'cache_aside'
  | 'write_through'
  | 'write_behind'
  | 'read_through'

export type BackpressurePolicy = 'buffer_drop' | 'shed_429' | 'block_producer'

export type TlsTerminationMode = 'edge_tls' | 'passthrough_mtls' | 'none'
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type RateLimitAlgorithm = 'token_bucket' | 'sliding_window' | 'fixed_window'
export type CacheMode = 'probabilistic' | 'always_hit' | 'always_miss'
export type ClientInteractionMode = 'http' | 'chat_message' | 'publish_event'
export type TenantIsolationMode =
  | 'none'
  | 'shared_rows'
  | 'schema_per_tenant'
  | 'database_per_tenant'

export interface ComponentRuntimeConfig {
  enabled?: boolean
  ipAddress?: string
  listenPort?: number
  interactionMode?: ClientInteractionMode
  interactionTarget?: string
  interactionPayload?: string
  tenantId?: string
  httpMethod?: HttpMethod
  requestUrl?: string
  requestBody?: string
  clientIpAddress?: string
  requestSequence?: number
  dnsRecords?: string
  responseStatus?: number
  responseBody?: string
  routingWeight?: number
  rateLimitAlgorithm?: RateLimitAlgorithm
  rateLimitBurst?: number
  cacheMode?: CacheMode
  blockedPaths?: string
  memoryMb?: number
  processingDelayMs?: number
  networkLatencyMs?: number
  maxThroughputRps?: number
  instances?: number
  autoscalingEnabled?: boolean
  maxInstances?: number
  concurrencyLimit?: number
  timeoutMs?: number
  retryCount?: number
  circuitBreakerEnabled?: boolean
  deliveryMode?: DeliveryMode
  queueBacking?: QueueBacking
  batchSize?: number
  maxQueueDepth?: number
  partitionCount?: number
  consumerConcurrency?: number
  deadLetterEnabled?: boolean
  backpressurePolicy?: BackpressurePolicy
  evictionPolicy?: CacheEvictionPolicy
  cacheWriteStrategy?: CacheWriteStrategy
  cacheTtlSec?: number
  cacheHitTargetPct?: number
  routingAlgorithm?: RoutingAlgorithm
  rateLimitRps?: number
  tlsTermination?: TlsTerminationMode
  compressionEnabled?: boolean
  replicationMode?: ReplicationMode
  tenantIsolationMode?: TenantIsolationMode
  consistencyMode?: ConsistencyMode
  shardCount?: number
  shardKeyStrategy?: ShardKeyStrategy
  readWriteSplitPct?: number
  replicationLagMs?: number
  connectionPoolSize?: number
  indexingStrategy?: IndexingStrategy
  coldStartMs?: number
  executionMode?: ExecutionMode
}

export interface DesignNode {
  id: string
  type: ModuleType
  name: string
  desc: string
  x: number
  y: number
  config?: ComponentRuntimeConfig
}

export interface DesignEdge {
  id: string
  from: string
  to: string
  label: string
  bidirectional?: boolean
  waypoint?: { x: number; y: number }
  routeBend?: 'auto' | 'flip'
}

export interface GeneratedComponent {
  id: string
  name: string
  type: string
  desc?: string
  /** Optional per-component tuning; sanitized against the type's field profile before hydration. */
  config?: Record<string, unknown>
}

export interface GeneratedLink {
  from: string
  to: string
  label?: string
}

export interface GeneratedClientRequest {
  method: HttpMethod
  path: string
  body?: string
}

export interface GeneratedClientResponse {
  status: number
  body: string
}

export interface GenerationResponse {
  summary: string
  clientOutput?: string
  clientRequest?: GeneratedClientRequest
  clientResponse?: GeneratedClientResponse
  flow: string[]
  components: GeneratedComponent[]
  links: GeneratedLink[]
}

export type Selection =
  | { kind: 'node'; id: string }
  | { kind: 'edge'; id: string }
  | { kind: 'group'; id: string }
  | null

export type ViewMode = '3d-iso' | '3d-orbit' | '2d'

export interface ArchitectureFolder {
  id: string
  name: string
  createdAt: number
  updatedAt: number
}

export interface ArchitectureFile {
  id: string
  name: string
  folderId: string | null
  createdAt: number
  updatedAt: number
  prompt: string
  detailLevel: DesignDetailLevel
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  summary: string
  clientOutput?: string
  flow: string[]
  trafficRps: number
  viewMode?: ViewMode
}

export interface WorkspaceFileIndex {
  version: 1
  activeFileId: string
  folders: ArchitectureFolder[]
  files: ArchitectureFile[]
}
