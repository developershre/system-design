import type {
  BackpressurePolicy,
  CacheEvictionPolicy,
  CacheWriteStrategy,
  ComponentRuntimeConfig,
  ConsistencyMode,
  DeliveryMode,
  DesignNode,
  ExecutionMode,
  IndexingStrategy,
  ModuleType,
  QueueBacking,
  RateLimitAlgorithm,
  ReplicationMode,
  RoutingAlgorithm,
  CacheMode,
  ShardKeyStrategy,
  TlsTerminationMode,
  TenantIsolationMode,
} from '../../types.js'

export type ComponentConfigArchetype =
  | 'queue'
  | 'compute'
  | 'gateway'
  | 'cache'
  | 'database'
  | 'automation'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  hint: string
}

export interface ComponentConfigSchema {
  archetype: ComponentConfigArchetype
  title: string
  subtitle: string
  memoryLabel: string
  delayLabel: string
  throughputLabel: string
  instancesLabel: string
  defaults: Required<
    Pick<
      ComponentRuntimeConfig,
      | 'memoryMb'
      | 'processingDelayMs'
      | 'networkLatencyMs'
      | 'maxThroughputRps'
      | 'instances'
      | 'timeoutMs'
      | 'retryCount'
      | 'circuitBreakerEnabled'
      | 'autoscalingEnabled'
      | 'maxInstances'
    >
  > &
    ComponentRuntimeConfig
  presets: Array<{
    id: 'starter' | 'balanced' | 'scale'
    label: string
    patch: ComponentRuntimeConfig
  }>
}

export interface NodeCapabilitySnapshot {
  archetype: ComponentConfigArchetype
  resolvedConfig: ComponentConfigSchema['defaults']
  activeInstances: number
  effectiveShards: number
  shardSkewFactor: number
  effectiveCapacityRps: number
  hopLatencyMs: number
  poolCapacityConns: number
  estimatedActiveConns: number
  utilizationPct: number
  readOffloadPct: number
}

export const QUEUE_BACKING_OPTIONS: Array<SelectOption<QueueBacking>> = [
  { value: 'in_memory', label: 'In-Memory Queue', hint: 'Fast RAM ring buffer (~1ms, volatile)' },
  { value: 'disk_wal', label: 'Persistent Disk WAL', hint: 'RabbitMQ-style durable disk queue' },
  { value: 'managed_sqs', label: 'Managed Cloud Queue', hint: 'Distributed SQS/SNS with retries & DLQ' },
  { value: 'partitioned_log', label: 'Partitioned Event Log', hint: 'Kafka/Redpanda ordered partitions' },
]

export const DELIVERY_MODE_OPTIONS: Array<SelectOption<DeliveryMode>> = [
  {
    value: 'fifo_one_by_one',
    label: 'One-by-one FIFO (Strict Order)',
    hint: 'Messages travel strictly sequentially per partition (1 item at a time)',
  },
  {
    value: 'concurrent_batch',
    label: 'Concurrent Batch Pull',
    hint: 'Consumers pull grouped batches in parallel across partitions',
  },
  {
    value: 'priority_queue',
    label: 'Priority Lane Ordering',
    hint: 'Urgent items skip ahead before standard background tasks',
  },
  {
    value: 'pub_sub_fanout',
    label: 'Pub/Sub Broadcast Fan-out',
    hint: 'Every subscribed consumer group receives a copy simultaneously',
  },
]

export const BACKPRESSURE_POLICY_OPTIONS: Array<SelectOption<BackpressurePolicy>> = [
  { value: 'shed_429', label: 'Load Shedding (429 / NACK)', hint: 'Protects latency by rejecting excess bursts cleanly' },
  { value: 'block_producer', label: 'Block Producer Flow', hint: 'Slows upstream writers instead of dropping messages' },
  { value: 'buffer_drop', label: 'Tail Drop Overflow', hint: 'Drops oldest/newest items when queue buffer hits limit' },
]

export const EXECUTION_MODE_OPTIONS: Array<SelectOption<ExecutionMode>> = [
  { value: 'sync_blocking', label: 'Sync Request / Reply', hint: 'Blocks worker thread until downstream returns' },
  { value: 'async_non_blocking', label: 'Async Event Loop', hint: 'High concurrency non-blocking I/O multiplexing' },
  { value: 'streaming', label: 'Streaming / Persistent', hint: 'Returns incremental SSE, gRPC, or WebSocket response chunks' },
]

export const ROUTING_ALGO_OPTIONS: Array<SelectOption<RoutingAlgorithm>> = [
  { value: 'round_robin', label: 'Round Robin', hint: 'Rotates evenly across healthy upstream nodes' },
  { value: 'least_connections', label: 'Least Connections', hint: 'Routes to backend with lowest active concurrency' },
  { value: 'ip_hash', label: 'Consistent IP Hash', hint: 'Pins client session locality & L1 cache affinity' },
  { value: 'weighted', label: 'Weighted Canary', hint: 'Splits percentage traffic across release rings' },
]

export const RATE_LIMIT_ALGORITHM_OPTIONS: Array<SelectOption<RateLimitAlgorithm>> = [
  { value: 'token_bucket', label: 'Token Bucket', hint: 'Allows a configurable burst, then refills at the steady rate' },
  { value: 'sliding_window', label: 'Sliding Window', hint: 'Enforces the quota over the most recent rolling interval' },
  { value: 'fixed_window', label: 'Fixed Window', hint: 'Resets the request quota at fixed interval boundaries' },
]

export const CACHE_MODE_OPTIONS: Array<SelectOption<CacheMode>> = [
  { value: 'probabilistic', label: 'Use target hit rate', hint: 'Deterministically samples a hit or miss from the configured hit rate' },
  { value: 'always_hit', label: 'Always hit', hint: 'Return cached content without contacting downstream storage' },
  { value: 'always_miss', label: 'Always miss', hint: 'Pass every request to the configured origin' },
]

export const TLS_MODE_OPTIONS: Array<SelectOption<TlsTerminationMode>> = [
  { value: 'edge_tls', label: 'Edge TLS 1.3 Termination', hint: 'Offloads TLS handshake & session resumption (+2ms)' },
  { value: 'passthrough_mtls', label: 'Strict mTLS Zero-Trust', hint: 'End-to-end mutual certificate verification (+6ms)' },
  { value: 'none', label: 'Plaintext Internal VPC', hint: 'No encryption overhead inside private subnet (+0ms)' },
]

export const EVICTION_POLICY_OPTIONS: Array<SelectOption<CacheEvictionPolicy>> = [
  { value: 'lru', label: 'LRU (Least Recently Used)', hint: 'Drops oldest untouched keys first' },
  { value: 'lfu', label: 'LFU (Most Popular)', hint: 'Retains heavy-hitter hot keys under churn' },
  { value: 'ttl_only', label: 'Fixed TTL Expiration', hint: 'Predictable staleness window with strict expiry' },
]

export const CACHE_WRITE_STRATEGY_OPTIONS: Array<SelectOption<CacheWriteStrategy>> = [
  { value: 'cache_aside', label: 'Cache-Aside (Lazy Load)', hint: 'App checks cache, falls back to DB on miss' },
  { value: 'read_through', label: 'Read-Through Proxy', hint: 'Cache transparently fetches DB misses cleanly' },
  { value: 'write_through', label: 'Write-Through (Sync)', hint: 'Writes cache + DB together (zero stale writes, +4ms write)' },
  { value: 'write_behind', label: 'Write-Behind (Async Coalesce)', hint: 'Buffers writes in RAM & flushes batches to DB (-45% DB writes)' },
]

export const REPLICATION_MODE_OPTIONS: Array<SelectOption<ReplicationMode>> = [
  { value: 'single_primary', label: 'Single Primary Node', hint: '1 read/write node (vertical scale only)' },
  { value: 'primary_read_replica', label: 'Primary + Read Replicas', hint: 'Splits read queries across follower replicas' },
  { value: 'multi_az_sync', label: 'Multi-AZ Sync Standby', hint: 'Synchronous WAL commit for HA (+5ms write latency)' },
  { value: 'sharded_cluster', label: 'Horizontally Sharded Cluster', hint: 'Partitions data & write throughput across N shards' },
]

export const SHARD_KEY_OPTIONS: Array<SelectOption<ShardKeyStrategy>> = [
  { value: 'consistent_hash', label: 'Consistent Hash Ring', hint: 'Even key spread (~1.05x skew), minimal resharding churn' },
  { value: 'hash_mod', label: 'Hash Modulo (tenant_id)', hint: 'Near-uniform write distribution (~1.08x skew)' },
  { value: 'range_partition', label: 'Range / Time Partition', hint: 'Fast range scans, but hot latest-partition skew (~1.42x)' },
  { value: 'geo_partition', label: 'Geo-Affinity Sharding', hint: 'Pins user region locally (-40% RTT) with regional skew (~1.18x)' },
]

export const INDEXING_STRATEGY_OPTIONS: Array<SelectOption<IndexingStrategy>> = [
  { value: 'btree_standard', label: 'Balanced B-Tree Index', hint: 'General-purpose OLTP read/write balance' },
  { value: 'covering_composite', label: 'Covering Composite Index', hint: 'Index-only lookups (-35% query ms, +15% RAM)' },
  { value: 'partitioned_index', label: 'Local Shard-Partitioned Index', hint: 'Keeps B-trees compact per shard (-25% tail ms)' },
  { value: 'minimal_writes', label: 'Write-Optimized (LSM / Minimal)', hint: 'Maximizes write ingest RPS (+8ms point reads)' },
]

export const CONSISTENCY_MODE_OPTIONS: Array<SelectOption<ConsistencyMode>> = [
  { value: 'strong_acid', label: 'Strong Linearizable / ACID', hint: 'Quorum/sync guarantees (+6ms latency penalty)' },
  { value: 'read_committed', label: 'Read Committed', hint: 'Standard OLTP isolation with minimal lock overhead' },
  { value: 'eventual', label: 'Eventual Consistency', hint: 'Fast local reads (-25% read ms), tolerates replica lag' },
]

export const TENANT_ISOLATION_OPTIONS: Array<SelectOption<TenantIsolationMode>> = [
  { value: 'none', label: 'No tenant isolation', hint: 'Single-tenant database or isolation handled elsewhere' },
  { value: 'shared_rows', label: 'Shared tables (tenant_id)', hint: 'Enforce tenant_id in every row, query, and unique key' },
  { value: 'schema_per_tenant', label: 'Schema per tenant', hint: 'Route each tenant to a separate database schema' },
  { value: 'database_per_tenant', label: 'Database per tenant', hint: 'Route each tenant to a dedicated database' },
]

/**
 * Components that only route, inspect, resolve, or deliver requests: they hold
 * no CPU, RAM, or server fleet of their own. Their config exposes request
 * capacity and latency but never memory, instance counts, or autoscaling.
 */
export const REQUEST_PATH_ONLY_TYPES: ReadonlySet<ModuleType> = new Set<ModuleType>([
  'client',
  'dns',
  'aws_route53',
  'aws_vpc',
  'cdn',
  'aws_cloudfront',
  'firewall',
  'aws_waf',
  'rate_limiter',
  'reverse_proxy',
  'nginx_ingress',
  'load_balancer',
  'aws_alb',
  'api_gateway',
  'aws_api_gateway',
  'service_mesh',
  'circuit_breaker',
  'grpc_gateway',
])

export function getComponentArchetype(type: ModuleType): ComponentConfigArchetype {
  switch (type) {
    case 'queue':
    case 'aws_sqs_sns':
    case 'aws_kinesis':
    case 'aws_eventbridge':
    case 'event_stream':
    case 'kafka_broker':
    case 'rabbitmq_broker':
    case 'worker':
    case 'dlq':
    case 'cdc_connector':
      return 'queue'
    case 'cache':
    case 'aws_elasticache':
      return 'cache'
    case 'client':
    case 'dns':
    case 'aws_route53':
    case 'cdn':
    case 'cdn_edge_worker':
    case 'aws_cloudfront':
    case 'firewall':
    case 'aws_waf':
    case 'reverse_proxy':
    case 'nginx_ingress':
    case 'load_balancer':
    case 'aws_alb':
    case 'api_gateway':
    case 'aws_api_gateway':
    case 'grpc_gateway':
    case 'circuit_breaker':
    case 'llm_gateway':
    case 'aws_vpc':
    case 'service_mesh':
    case 'auth':
    case 'aws_cognito':
    case 'rate_limiter':
      return 'gateway'
    case 'database':
    case 'postgres_sql':
    case 'mongodb_nosql':
    case 'timeseries_db':
    case 'graph_db':
    case 'vector_db':
    case 'data_warehouse':
    case 'aws_redshift':
    case 'object_storage':
    case 'aws_rds':
    case 'aws_dynamodb':
    case 'aws_s3':
    case 'search':
    case 'distributed_lock':
      return 'database'
    case 'n8n':
    case 'zapier_make':
    case 'temporal_workflow':
    case 'aws_step_functions':
    case 'airflow_etl':
    case 'etl_pipeline':
    case 'rag_indexer':
    case 'blob_cdn_origin':
    case 'rpa_bot':
    case 'webhook':
    case 'cron':
    case 'monitoring':
    case 'aws_cloudwatch':
    case 'prometheus_grafana':
    case 'opentelemetry_collector':
    case 'audit_log':
    case 'secrets_vault':
    case 'aws_secrets_manager':
    case 'feature_flags':
    case 'payment_gateway':
    case 'notifications':
    case 'terraform':
    case 'cicd':
      return 'automation'
    default:
      return 'compute'
  }
}

export function getConfigSchemaForModule(type: ModuleType): ComponentConfigSchema {
  const archetype = getComponentArchetype(type)

  switch (archetype) {
    case 'queue': {
      const isStream =
        type === 'event_stream' || type === 'aws_kinesis' || type === 'cdc_connector'
      const isWorker = type === 'worker'
      const isSqs =
        type === 'aws_sqs_sns' || type === 'aws_eventbridge' || type === 'dlq'
      return {
        archetype: 'queue',
        title: isStream
          ? 'Stream Partitions, Lag & Delivery'
          : isWorker
            ? 'Worker Pool, Concurrency & DLQ'
            : 'Queue Engine, Partitions & Flow Control',
        subtitle:
          'Tune queue partitions, per-message delay, 1-by-1 FIFO vs batch pull, dead-letter handling, and backpressure.',
        memoryLabel: 'Buffer Memory (MB)',
        delayLabel: isWorker ? 'Job Processing (ms)' : 'Dispatch Delay (ms)',
        throughputLabel: 'Capacity / Partition (msg/s)',
        instancesLabel: isStream ? 'Consumer Group Nodes' : 'Consumer Workers',
        defaults: {
          memoryMb: isStream ? 4096 : 1024,
          processingDelayMs: isWorker ? 65 : 22,
          networkLatencyMs: 2,
          maxThroughputRps: isStream ? 25000 : isWorker ? 1500 : 8000,
          instances: isStream ? 4 : isWorker ? 3 : 2,
          partitionCount: isStream ? 8 : isWorker ? 4 : 2,
          consumerConcurrency: isWorker ? 8 : 4,
          queueBacking: isStream
            ? 'partitioned_log'
            : isSqs
              ? 'managed_sqs'
              : 'disk_wal',
          deliveryMode: isWorker ? 'concurrent_batch' : 'fifo_one_by_one',
          batchSize: isWorker ? 8 : 1,
          maxQueueDepth: isStream ? 250000 : 25000,
          deadLetterEnabled: true,
          backpressurePolicy: 'shed_429',
          timeoutMs: 5000,
          retryCount: 2,
          circuitBreakerEnabled: false,
          autoscalingEnabled: false,
          maxInstances: 12,
        },
        presets: [
          {
            id: 'starter',
            label: 'Strict 1-by-1',
            patch: {
              memoryMb: 512,
              processingDelayMs: 50,
              networkLatencyMs: 2,
              maxThroughputRps: 2500,
              instances: 1,
              partitionCount: 1,
              consumerConcurrency: 1,
              deliveryMode: 'fifo_one_by_one',
              batchSize: 1,
              maxQueueDepth: 5000,
            },
          },
          {
            id: 'balanced',
            label: 'Partitioned Batch',
            patch: {
              memoryMb: 2048,
              processingDelayMs: 15,
              networkLatencyMs: 2,
              maxThroughputRps: 12000,
              instances: 4,
              partitionCount: 8,
              consumerConcurrency: 8,
              deliveryMode: 'concurrent_batch',
              batchSize: 16,
              maxQueueDepth: 80000,
              deadLetterEnabled: true,
            },
          },
          {
            id: 'scale',
            label: 'Kafka High-Scale',
            patch: {
              memoryMb: 16384,
              processingDelayMs: 4,
              networkLatencyMs: 1,
              maxThroughputRps: 50000,
              instances: 12,
              partitionCount: 32,
              consumerConcurrency: 16,
              queueBacking: 'partitioned_log',
              deliveryMode: 'concurrent_batch',
              batchSize: 64,
              maxQueueDepth: 1000000,
              deadLetterEnabled: true,
              autoscalingEnabled: true,
              maxInstances: 24,
            },
          },
        ],
      }
    }

    case 'cache':
      return {
        archetype: 'cache',
        title: 'Memory Store, Eviction & Write Strategy',
        subtitle:
          'Configure RAM capacity, write-through/behind strategy, TTL, eviction policy, and hit ratio targets.',
        memoryLabel: 'Allocated RAM (MB)',
        delayLabel: 'Lookup Latency (ms)',
        throughputLabel: 'Ops / Shard (req/s)',
        instancesLabel: 'Cluster Shards',
        defaults: {
          memoryMb: 2048,
          processingDelayMs: 2,
          networkLatencyMs: 1,
          maxThroughputRps: 60000,
          instances: 2,
          evictionPolicy: 'lru',
          cacheWriteStrategy: 'cache_aside',
          cacheTtlSec: 300,
          cacheHitTargetPct: 82,
          cacheMode: 'probabilistic',
          connectionPoolSize: 400,
          timeoutMs: 250,
          retryCount: 1,
          circuitBreakerEnabled: true,
          autoscalingEnabled: false,
          maxInstances: 12,
        },
        presets: [
          {
            id: 'starter',
            label: 'Small 512MB',
            patch: {
              memoryMb: 512,
              processingDelayMs: 2,
              maxThroughputRps: 25000,
              instances: 1,
              cacheHitTargetPct: 68,
              cacheTtlSec: 120,
              cacheWriteStrategy: 'cache_aside',
            },
          },
          {
            id: 'balanced',
            label: 'Read-Through 8GB',
            patch: {
              memoryMb: 8192,
              processingDelayMs: 1,
              maxThroughputRps: 90000,
              instances: 3,
              cacheHitTargetPct: 88,
              cacheTtlSec: 600,
              cacheWriteStrategy: 'read_through',
              evictionPolicy: 'lfu',
            },
          },
          {
            id: 'scale',
            label: 'Write-Behind 32GB',
            patch: {
              memoryMb: 32768,
              processingDelayMs: 1,
              maxThroughputRps: 220000,
              instances: 8,
              cacheHitTargetPct: 95,
              cacheTtlSec: 1800,
              cacheWriteStrategy: 'write_behind',
              evictionPolicy: 'lfu',
            },
          },
        ],
      }

    case 'database': {
      const isNoSql =
        type === 'aws_dynamodb' || type === 'mongodb_nosql' || type === 'vector_db'
      const isObject = type === 'aws_s3' || type === 'object_storage'
      return {
        archetype: 'database',
        title: isObject ? 'Object Store & Replication' : 'Sharding, Replication & Query Tuning',
        subtitle:
          'Configure horizontal shard count, shard key distribution, read/write replica split, connection pool, and query indexing.',
        memoryLabel: isObject ? 'Edge Buffer (MB)' : 'Buffer Pool RAM (MB)',
        delayLabel: isObject ? 'Object I/O Delay (ms)' : 'Query Execution (ms)',
        throughputLabel: 'Capacity / Shard (req/s)',
        instancesLabel: 'Read Replicas',
        defaults: {
          memoryMb: isObject ? 2048 : 4096,
          processingDelayMs: isNoSql ? 6 : isObject ? 16 : 14,
          networkLatencyMs: isObject ? 6 : 2,
          maxThroughputRps: isNoSql ? 22000 : isObject ? 18000 : 4500,
          instances: isNoSql ? 3 : 1,
          replicationMode: isNoSql ? 'sharded_cluster' : 'single_primary',
          consistencyMode: isNoSql ? 'eventual' : 'strong_acid',
          shardCount: isNoSql ? 4 : 1,
          shardKeyStrategy: 'consistent_hash',
          readWriteSplitPct: 70,
          replicationLagMs: isNoSql ? 25 : 40,
          connectionPoolSize: isNoSql ? 800 : 200,
          indexingStrategy: isNoSql ? 'partitioned_index' : 'btree_standard',
          timeoutMs: 2500,
          retryCount: 1,
          circuitBreakerEnabled: false,
          autoscalingEnabled: false,
          maxInstances: 16,
        },
        presets: [
          {
            id: 'starter',
            label: 'Single Node',
            patch: {
              memoryMb: 1024,
              processingDelayMs: 18,
              maxThroughputRps: 3500,
              instances: 1,
              replicationMode: 'single_primary',
              shardCount: 1,
              connectionPoolSize: 100,
              consistencyMode: 'strong_acid',
            },
          },
          {
            id: 'balanced',
            label: 'Primary + 3 Replicas',
            patch: {
              memoryMb: 8192,
              processingDelayMs: 9,
              maxThroughputRps: 10000,
              instances: 3,
              replicationMode: 'primary_read_replica',
              shardCount: 1,
              readWriteSplitPct: 80,
              replicationLagMs: 15,
              connectionPoolSize: 400,
              indexingStrategy: 'covering_composite',
            },
          },
          {
            id: 'scale',
            label: '8-Shard Consistent Hash',
            patch: {
              memoryMb: 32768,
              processingDelayMs: 5,
              networkLatencyMs: 1,
              maxThroughputRps: 25000,
              instances: 3,
              replicationMode: 'sharded_cluster',
              shardCount: 8,
              shardKeyStrategy: 'consistent_hash',
              readWriteSplitPct: 75,
              replicationLagMs: 12,
              connectionPoolSize: 600,
              indexingStrategy: 'partitioned_index',
              consistencyMode: 'read_committed',
            },
          },
        ],
      }
    }

    case 'gateway': {
      const isLoadBalancer =
        type === 'load_balancer' || type === 'aws_alb' || type === 'kubernetes' ||
        type === 'aws_eks' || type === 'service_mesh'
      const isRateLimiter = type === 'rate_limiter'
      const isFirewall = type === 'firewall' || type === 'aws_waf'
      const isCdn = type === 'cdn' || type === 'aws_cloudfront'
      const isClient = type === 'client'
      const isDns = type === 'dns' || type === 'aws_route53'
      const isVpc = type === 'aws_vpc'
      return {
        archetype: 'gateway',
        title: isClient
          ? 'Client Request Behavior'
          : isDns
            ? 'DNS Resolution & Records'
            : isVpc
              ? 'Network Boundary'
              : isLoadBalancer
                ? 'Backend Routing & Health'
                : isRateLimiter
                  ? 'Request Quota & Burst Policy'
                  : isFirewall
                    ? 'Traffic Inspection & Filtering'
                    : isCdn
                      ? 'Edge Cache & Delivery'
                      : 'API Routing, TLS & Resilience',
        subtitle: isClient
          ? 'Configure and send an HTTP request, chat message, or event through the connected architecture. No external network request is made.'
          : isDns
            ? 'Register the hostnames this architecture resolves before traffic reaches the edge. Capacity and routing settings do not apply to name lookups.'
            : isVpc
              ? 'Network boundary that groups and gates connected components; it does not process requests itself.'
              : isLoadBalancer
                ? 'Choose how each request is assigned to one healthy connected backend. Backend target weights are configured on the backend.'
                : isRateLimiter
                  ? 'Set the steady request quota, burst allowance, and window algorithm. Requests over quota receive HTTP 429.'
                  : isFirewall
                    ? 'Configure inspection capacity and optional URL paths to deny before traffic reaches application services.'
                    : isCdn
                      ? 'Tune edge delivery capacity and request latency for cacheable content.'
                      : 'Fine-tune proxy latency, request limits, compression, TLS overhead, and circuit-breaker protection.',
        memoryLabel: isLoadBalancer ? 'Routing Table RAM (MB)' : isFirewall ? 'Inspection RAM (MB)' : isCdn ? 'Edge Cache RAM (MB)' : 'Gateway RAM (MB)',
        delayLabel:
          isCdn
            ? 'Edge POP Delay (ms)'
            : 'Proxy / Inspection (ms)',
        throughputLabel: REQUEST_PATH_ONLY_TYPES.has(type)
          ? 'Request Capacity (req/s)'
          : 'Capacity / Node (req/s)',
        instancesLabel: 'Edge / Gateway Nodes',
        defaults: {
          memoryMb: 1024,
          processingDelayMs: type === 'auth' ? 8 : 3,
          networkLatencyMs: type === 'client' ? 28 : type === 'cdn' || type === 'aws_cloudfront' ? 8 : 2,
          maxThroughputRps: type === 'client' ? 120000 : 35000,
          instances: 2,
          routingAlgorithm: 'least_connections',
          rateLimitRps: type === 'api_gateway' || type === 'firewall' ? 25000 : 120000,
          rateLimitAlgorithm: 'token_bucket',
          rateLimitBurst: type === 'rate_limiter' ? 100 : 25000,
          blockedPaths: '',
          tlsTermination: 'edge_tls',
          compressionEnabled: true,
          timeoutMs: 3000,
          retryCount: 1,
          circuitBreakerEnabled: type === 'api_gateway' || type === 'service_mesh' || type === 'load_balancer',
          autoscalingEnabled: false,
          maxInstances: 16,
        },
        presets: [
          {
            id: 'starter',
            label: 'Single Proxy',
            patch: {
              memoryMb: 512,
              processingDelayMs: 4,
              networkLatencyMs: 4,
              maxThroughputRps: 15000,
              instances: 1,
              rateLimitRps: 15000,
              circuitBreakerEnabled: false,
            },
          },
          {
            id: 'balanced',
            label: 'HA + Circuit Breaker',
            patch: {
              memoryMb: 2048,
              processingDelayMs: 2,
              networkLatencyMs: 2,
              maxThroughputRps: 45000,
              instances: 3,
              rateLimitRps: 60000,
              routingAlgorithm: 'least_connections',
              circuitBreakerEnabled: true,
              compressionEnabled: true,
            },
          },
          {
            id: 'scale',
            label: 'Global Anycast Edge',
            patch: {
              memoryMb: 8192,
              processingDelayMs: 1,
              networkLatencyMs: 1,
              maxThroughputRps: 160000,
              instances: 8,
              rateLimitRps: 500000,
              routingAlgorithm: 'ip_hash',
              tlsTermination: 'edge_tls',
              circuitBreakerEnabled: true,
              autoscalingEnabled: true,
              maxInstances: 24,
            },
          },
        ],
      }
    }

    case 'automation': {
      const isIac = type === 'terraform'
      const isCiCd = type === 'cicd'
      return {
        archetype: 'automation',
        title: isIac
          ? 'Infrastructure Provisioning'
          : isCiCd
            ? 'Build & Deploy Pipeline'
            : 'Workflow Execution, Retries & Pacing',
        subtitle: isIac
          ? 'Provisions the surrounding infrastructure; it runs outside the live request path.'
          : isCiCd
            ? 'Builds, tests, and releases the application; it runs outside the live request path.'
            : 'Configure step concurrency, memory footprint, dead-letter safety, and execution delay.',
        memoryLabel: 'Runner RAM (MB)',
        delayLabel: 'Step Latency (ms)',
        throughputLabel: 'Jobs / Runner (req/s)',
        instancesLabel: 'Active Runners',
        defaults: {
          memoryMb: type === 'rpa_bot' ? 4096 : 1024,
          processingDelayMs: type === 'rpa_bot' ? 160 : 30,
          networkLatencyMs: 4,
          maxThroughputRps: type === 'webhook' ? 25000 : 5000,
          instances: 2,
          deliveryMode: type === 'temporal_workflow' ? 'fifo_one_by_one' : 'concurrent_batch',
          executionMode: 'async_non_blocking',
          batchSize: type === 'cron' ? 20 : 4,
          deadLetterEnabled: true,
          timeoutMs: 8000,
          retryCount: 2,
          circuitBreakerEnabled: true,
          autoscalingEnabled: false,
          maxInstances: 16,
        },
        presets: [
          {
            id: 'starter',
            label: '1-by-1 Safe',
            patch: {
              memoryMb: 512,
              processingDelayMs: 50,
              maxThroughputRps: 1500,
              instances: 1,
              deliveryMode: 'fifo_one_by_one',
              batchSize: 1,
            },
          },
          {
            id: 'balanced',
            label: 'Async Pool',
            patch: {
              memoryMb: 2048,
              processingDelayMs: 20,
              maxThroughputRps: 10000,
              instances: 4,
              deliveryMode: 'concurrent_batch',
              batchSize: 10,
              circuitBreakerEnabled: true,
            },
          },
          {
            id: 'scale',
            label: 'Autoscale Fleet',
            patch: {
              memoryMb: 8192,
              processingDelayMs: 8,
              maxThroughputRps: 32000,
              instances: 8,
              deliveryMode: 'concurrent_batch',
              batchSize: 30,
              autoscalingEnabled: true,
              maxInstances: 24,
            },
          },
        ],
      }
    }

    case 'compute':
    default: {
      const isLambda = type === 'aws_lambda'
      const isK8s = type === 'kubernetes'
      const isAi = type === 'ai_agent'
      return {
        archetype: 'compute',
        title: isLambda
          ? 'Serverless Concurrency & Cold Start'
          : isK8s
            ? 'Kubernetes HPA, Pods & Latency'
            : 'Compute Pool, Latency & Resilience',
        subtitle:
          'Tune worker concurrency, autoscaling ceiling, cold start penalty, timeouts, and retry blast radius.',
        memoryLabel: isLambda ? 'Function RAM (MB)' : 'RAM / Instance (MB)',
        delayLabel: isAi ? 'Model Inference (ms)' : 'Handler Latency (ms)',
        throughputLabel: 'Capacity / Instance (req/s)',
        instancesLabel: isK8s ? 'Min Replicas (Pods)' : isLambda ? 'Warm Concurrency' : 'Instances',
        defaults: {
          memoryMb: isAi ? 8192 : isLambda ? 1024 : 2048,
          processingDelayMs: isAi ? 110 : 18,
          networkLatencyMs: 2,
          maxThroughputRps: isLambda ? 12000 : isK8s ? 15000 : 7000,
          instances: isK8s ? 4 : isLambda ? 6 : 2,
          executionMode: isAi ? 'streaming' : isLambda ? 'async_non_blocking' : 'async_non_blocking',
          coldStartMs: isLambda ? 110 : 0,
          concurrencyLimit: isK8s ? 250 : 150,
          compressionEnabled: false,
          timeoutMs: isAi ? 12000 : 2000,
          retryCount: 1,
          circuitBreakerEnabled: isK8s,
          autoscalingEnabled: isK8s || isLambda,
          maxInstances: isK8s ? 24 : isLambda ? 40 : 12,
        },
        presets: [
          {
            id: 'starter',
            label: '1x Fixed',
            patch: {
              memoryMb: 512,
              processingDelayMs: 32,
              maxThroughputRps: 2500,
              instances: 1,
              autoscalingEnabled: false,
              coldStartMs: isLambda ? 220 : 0,
              executionMode: 'sync_blocking',
            },
          },
          {
            id: 'balanced',
            label: 'Async + Autoscale',
            patch: {
              memoryMb: 2048,
              processingDelayMs: 14,
              maxThroughputRps: 9000,
              instances: 4,
              autoscalingEnabled: true,
              maxInstances: 16,
              executionMode: 'async_non_blocking',
              circuitBreakerEnabled: true,
              coldStartMs: isLambda ? 45 : 0,
            },
          },
          {
            id: 'scale',
            label: 'Low-Latency Fleet',
            patch: {
              memoryMb: 8192,
              processingDelayMs: 6,
              networkLatencyMs: 1,
              maxThroughputRps: 22000,
              instances: 10,
              autoscalingEnabled: true,
              maxInstances: 48,
              executionMode: 'async_non_blocking',
              circuitBreakerEnabled: true,
              coldStartMs: 0,
              concurrencyLimit: 500,
            },
          },
        ],
      }
    }
  }
}

export function resolveNodeConfig(node: DesignNode): ComponentConfigSchema['defaults'] {
  const schema = getConfigSchemaForModule(node.type)
  const runtimeDefaults: ComponentRuntimeConfig = {
    enabled: true,
    routingWeight: 1,
    ...(node.type === 'client'
      ? {
          interactionMode: 'http',
          interactionTarget: '',
          interactionPayload: '',
          tenantId: '',
          httpMethod: 'GET',
          requestUrl: 'http://api.local/health',
          requestBody: '',
          clientIpAddress: '203.0.113.10',
          requestSequence: 0,
        }
      : {}),
    ...(getComponentArchetype(node.type) === 'database'
      ? { tenantIsolationMode: 'none' }
      : {}),
    ...(node.type === 'dns' || node.type === 'aws_route53'
      ? { dnsRecords: 'api.local=10.0.0.10' }
      : {}),
    ...(node.type === 'service'
      ? {
          ipAddress: '10.0.0.10',
          listenPort: 3000,
          responseStatus: 200,
          responseBody: '{"ok":true,"service":"api"}',
        }
      : {}),
  }
  return {
    ...schema.defaults,
    ...runtimeDefaults,
    ...(node.config ?? {}),
  }
}

export function getShardSkewFactor(strategy?: ShardKeyStrategy): number {
  switch (strategy) {
    case 'consistent_hash':
      return 1.05
    case 'hash_mod':
      return 1.08
    case 'geo_partition':
      return 1.18
    case 'range_partition':
      return 1.42
    default:
      return 1.05
  }
}

/**
 * Unified systems-engineering calculation for node capacity, sharding speedup,
 * hop latency, Little's Law concurrency, and utilization. Shared between Inspector & Simulator.
 */
export function computeNodeCapabilities(
  node: DesignNode,
  trafficRps: number,
  effectiveInboundRps?: number,
): NodeCapabilitySnapshot {
  const archetype = getComponentArchetype(node.type)
  const cfg = resolveNodeConfig(node)
  const demandRps = effectiveInboundRps ?? trafficRps

  let activeInstances = Math.max(1, cfg.instances)
  let effectiveShards = 1
  let shardSkewFactor = 1
  let readOffloadPct = 0

  if (archetype === 'database') {
    const rep = cfg.replicationMode ?? 'single_primary'
    const shards = rep === 'sharded_cluster' ? Math.max(2, cfg.shardCount ?? 4) : 1
    effectiveShards = shards
    shardSkewFactor = rep === 'sharded_cluster' ? getShardSkewFactor(cfg.shardKeyStrategy) : 1

    const replicaReadShare =
      rep === 'primary_read_replica' || rep === 'sharded_cluster'
        ? Math.max(0, Math.min(95, cfg.readWriteSplitPct ?? 70)) / 100
        : 0
    readOffloadPct = Math.round(replicaReadShare * 100)

    const replicaBoost =
      rep === 'primary_read_replica'
        ? 1 + Math.max(0, cfg.instances) * 0.72 * replicaReadShare
        : rep === 'sharded_cluster'
          ? 1 + Math.max(0, cfg.instances - 1) * 0.35 * replicaReadShare
          : rep === 'multi_az_sync'
            ? 1.15
            : 1

    if (cfg.autoscalingEnabled) {
      const capPerReplica = Math.max(1, cfg.maxThroughputRps) * shards
      const needed = Math.ceil((demandRps * shardSkewFactor) / capPerReplica)
      activeInstances = Math.min(Math.max(cfg.instances, cfg.maxInstances), Math.max(cfg.instances, needed))
    }

    const baseCap = (cfg.maxThroughputRps * shards * replicaBoost) / shardSkewFactor
    const effectiveCapacityRps = Math.max(1, Math.round(baseCap))

    // Query latency model: indexing, consistency, multi-AZ sync & geo-sharding adjustments
    let hopMs = cfg.processingDelayMs + cfg.networkLatencyMs
    if (cfg.indexingStrategy === 'covering_composite') hopMs *= 0.68
    else if (cfg.indexingStrategy === 'partitioned_index') hopMs *= 0.78
    else if (cfg.indexingStrategy === 'minimal_writes') hopMs += 5

    if (cfg.consistencyMode === 'strong_acid') hopMs += 5
    else if (cfg.consistencyMode === 'eventual') hopMs *= 0.78

    if (rep === 'multi_az_sync') hopMs += 5
    if (rep === 'sharded_cluster' && cfg.shardKeyStrategy === 'geo_partition') {
      hopMs = Math.max(2, hopMs - Math.round(cfg.networkLatencyMs * 0.45))
    }

    const hopLatencyMs = Math.max(1, Math.round(hopMs))
    const poolCapacityConns = Math.max(5, (cfg.connectionPoolSize ?? 200) * shards)
    const estimatedActiveConns = Math.round(demandRps * (hopLatencyMs / 1000))
    const utilizationPct = Math.round((demandRps / effectiveCapacityRps) * 100)

    return {
      archetype,
      resolvedConfig: cfg,
      activeInstances,
      effectiveShards,
      shardSkewFactor,
      effectiveCapacityRps,
      hopLatencyMs,
      poolCapacityConns,
      estimatedActiveConns,
      utilizationPct,
      readOffloadPct,
    }
  }

  // Autoscaling for compute / queue / gateway / automation
  if (cfg.autoscalingEnabled) {
    const needed = Math.ceil(demandRps / Math.max(1, cfg.maxThroughputRps))
    activeInstances = Math.min(
      Math.max(cfg.instances, cfg.maxInstances),
      Math.max(cfg.instances, needed),
    )
  }

  let effectiveCapacityRps = cfg.maxThroughputRps * activeInstances
  let hopMs = cfg.processingDelayMs + cfg.networkLatencyMs + (cfg.coldStartMs ?? 0)

  if (archetype === 'queue') {
    const partitions = Math.max(1, cfg.partitionCount ?? activeInstances)
    effectiveShards = partitions
    const workers = Math.min(activeInstances * Math.max(1, cfg.consumerConcurrency ?? 1), partitions * Math.max(1, cfg.consumerConcurrency ?? 1))
    if (cfg.deliveryMode === 'fifo_one_by_one') {
      // Strictly 1 message in-flight per partition at a time
      const parallelLanes = Math.min(activeInstances, partitions)
      const fifoDrain = Math.round((1000 / Math.max(1, cfg.processingDelayMs)) * parallelLanes)
      effectiveCapacityRps = Math.max(1, Math.min(effectiveCapacityRps, fifoDrain))
    } else if (cfg.deliveryMode === 'concurrent_batch') {
      const batchBoost = Math.min(4, 1 + Math.log2(Math.max(1, cfg.batchSize ?? 1)) * 0.35)
      effectiveCapacityRps = Math.max(1, Math.round(cfg.maxThroughputRps * Math.max(1, Math.min(activeInstances, partitions)) * batchBoost))
      hopMs = Math.max(1, hopMs * 0.85)
    } else {
      effectiveCapacityRps = Math.max(1, Math.round(cfg.maxThroughputRps * Math.min(workers, partitions * 4)))
    }
  } else if (archetype === 'gateway') {
    if (cfg.tlsTermination === 'edge_tls') hopMs += 2
    else if (cfg.tlsTermination === 'passthrough_mtls') hopMs += 6
    if (cfg.compressionEnabled) hopMs = Math.max(1, hopMs * 0.84)
    if (cfg.rateLimitRps !== undefined) {
      effectiveCapacityRps = Math.min(effectiveCapacityRps, cfg.rateLimitRps * activeInstances)
    }
  } else if (archetype === 'compute' || archetype === 'automation') {
    if (cfg.executionMode === 'sync_blocking') {
      hopMs *= 1.15
    } else if (cfg.executionMode === 'async_non_blocking') {
      effectiveCapacityRps = Math.round(effectiveCapacityRps * 1.2)
    }
    if (cfg.compressionEnabled) hopMs = Math.max(1, hopMs * 0.9)
  } else if (archetype === 'cache') {
    if (cfg.cacheWriteStrategy === 'write_through') hopMs += 2
    else if (cfg.cacheWriteStrategy === 'write_behind') effectiveCapacityRps = Math.round(effectiveCapacityRps * 1.15)
  }

  effectiveCapacityRps = Math.max(1, effectiveCapacityRps)
  const hopLatencyMs = Math.max(1, Math.round(hopMs))
  const poolCapacityConns = Math.max(
    10,
    (cfg.concurrencyLimit ?? cfg.connectionPoolSize ?? 250) * activeInstances,
  )
  const estimatedActiveConns = Math.round(demandRps * (hopLatencyMs / 1000))
  const utilizationPct = Math.round((demandRps / effectiveCapacityRps) * 100)

  return {
    archetype,
    resolvedConfig: cfg,
    activeInstances,
    effectiveShards,
    shardSkewFactor,
    effectiveCapacityRps,
    hopLatencyMs,
    poolCapacityConns,
    estimatedActiveConns,
    utilizationPct,
    readOffloadPct,
  }
}

export function summarizeNodeConfig(node: DesignNode): string {
  const cfg = resolveNodeConfig(node)
  const schema = getConfigSchemaForModule(node.type)
  const memLabel =
    cfg.memoryMb >= 1024
      ? `${(cfg.memoryMb / 1024).toFixed(cfg.memoryMb % 1024 === 0 ? 0 : 1)}GB`
      : `${cfg.memoryMb}MB`

  if (schema.archetype === 'queue') {
    const parts = cfg.partitionCount ?? cfg.instances
    const modeTag =
      cfg.deliveryMode === 'fifo_one_by_one'
        ? `1-by-1 FIFO (${parts}P)`
        : cfg.deliveryMode === 'pub_sub_fanout'
          ? `Fan-out (${parts}P)`
          : cfg.deliveryMode === 'priority_queue'
            ? `Priority (${parts}P)`
            : `Batch ×${cfg.batchSize ?? 1} (${parts}P)`
    return `${modeTag} · ${memLabel} · ${cfg.processingDelayMs}ms`
  }
  if (schema.archetype === 'cache') {
    const strat =
      cfg.cacheWriteStrategy === 'write_behind'
        ? 'Write-Behind'
        : cfg.cacheWriteStrategy === 'write_through'
          ? 'Write-Through'
          : cfg.cacheWriteStrategy === 'read_through'
            ? 'Read-Through'
            : 'Cache-Aside'
    const cacheMode =
      cfg.cacheMode === 'always_hit'
        ? 'Forced Hit'
        : cfg.cacheMode === 'always_miss'
          ? 'Forced Miss'
          : `${cfg.cacheHitTargetPct ?? 82}% target`
    return `${strat} · ${memLabel} · ${cacheMode}`
  }
  if (schema.archetype === 'database') {
    const rep =
      cfg.replicationMode === 'sharded_cluster'
        ? `${cfg.shardCount ?? 4} Shards`
        : cfg.replicationMode === 'primary_read_replica'
          ? `1P+${cfg.instances}R`
          : cfg.replicationMode === 'multi_az_sync'
            ? 'Multi-AZ'
            : 'Single Node'
    return `${rep} · ${memLabel} · ${cfg.processingDelayMs}ms`
  }
  if (schema.archetype === 'gateway') {
    if (node.type === 'rate_limiter') {
      return `${(cfg.rateLimitRps ?? 0).toLocaleString()} req/s + ${cfg.rateLimitBurst ?? 0} burst · ${cfg.rateLimitAlgorithm ?? 'token_bucket'}`
    }
    if (node.type === 'firewall' || node.type === 'aws_waf') {
      const deniedPathCount = (cfg.blockedPaths ?? '').split(/\r?\n/).filter((path) => path.trim()).length
      return `${deniedPathCount} denied path${deniedPathCount === 1 ? '' : 's'} · ${cfg.maxThroughputRps.toLocaleString()} rps`
    }
    if (['load_balancer', 'aws_alb', 'service_mesh'].includes(node.type)) {
      return `${cfg.routingAlgorithm ?? 'round_robin'} · ${cfg.maxThroughputRps.toLocaleString()} rps`
    }
    if (['kubernetes', 'aws_eks'].includes(node.type)) {
      return `${cfg.routingAlgorithm ?? 'round_robin'} · ${cfg.instances} nodes · ${cfg.maxThroughputRps.toLocaleString()} rps/node`
    }
  }
  // Request-handling components (DNS, gateways, proxies, CDN...) size their
  // capacity in req/s only — they have no server fleet or memory to report.
  if (REQUEST_PATH_ONLY_TYPES.has(node.type)) {
    return `${cfg.maxThroughputRps.toLocaleString()} rps · ${cfg.processingDelayMs + cfg.networkLatencyMs}ms`
  }
  const scaleTag = cfg.autoscalingEnabled ? `${cfg.instances}..${cfg.maxInstances}×` : `${cfg.instances}×`
  return `${scaleTag} ${memLabel} · ${cfg.processingDelayMs + cfg.networkLatencyMs}ms`
}
