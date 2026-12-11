import type { ComponentRuntimeConfig, ModuleType } from '../../types.js'
import {
  BACKPRESSURE_POLICY_OPTIONS,
  CACHE_MODE_OPTIONS,
  CACHE_WRITE_STRATEGY_OPTIONS,
  CONSISTENCY_MODE_OPTIONS,
  DELIVERY_MODE_OPTIONS,
  EVICTION_POLICY_OPTIONS,
  EXECUTION_MODE_OPTIONS,
  INDEXING_STRATEGY_OPTIONS,
  QUEUE_BACKING_OPTIONS,
  RATE_LIMIT_ALGORITHM_OPTIONS,
  REPLICATION_MODE_OPTIONS,
  ROUTING_ALGO_OPTIONS,
  SHARD_KEY_OPTIONS,
  TLS_MODE_OPTIONS,
  TENANT_ISOLATION_OPTIONS,
  getComponentArchetype,
  getConfigSchemaForModule,
  REQUEST_PATH_ONLY_TYPES,
  type ComponentConfigArchetype,
} from './componentConfig.js'

/**
 * Single source of truth for which runtime-config fields each component type
 * exposes. The same specs drive:
 *  - the inspector (which tabs/fields a component shows),
 *  - the AI prompt (which fields the model may return per component),
 *  - AI config sanitization (clamping/enums before a generated design hydrates).
 */

export type ConfigFieldKind = 'number' | 'boolean' | 'enum' | 'text'

export interface ConfigFieldSpec {
  key: keyof ComponentRuntimeConfig
  kind: ConfigFieldKind
  /** Human label used in the inspector and AI prompt. */
  label: string
  /** Which inspector tab / capability gate owns this field. */
  group: 'capacity' | 'resilience' | 'archetype' | 'runtime'
  /** Simulator families that expose this field, or 'core' for every tunable family. */
  families: readonly ComponentConfigArchetype[] | 'core'
  /** Restrict the field to these exact module types (e.g. load balancers only). */
  types?: readonly ModuleType[]
  /** Hide the field for these module types within its family. */
  excludeTypes?: readonly ModuleType[]
  min?: number
  max?: number
  enumValues?: readonly string[]
  maxLength?: number
  /** false = managed by the simulator/hydrator; never accepted from AI output. */
  ai?: boolean
  /**
   * CPU/RAM/server-fleet sizing. Only components that run code or store data
   * expose these; request-handling components (DNS, gateways, proxies, CDN…)
   * never show or accept them.
   */
  resource?: true
}

const optionValues = <T extends string>(options: ReadonlyArray<{ value: T }>): readonly string[] =>
  options.map((option) => option.value)

const HTTP_METHOD_VALUES = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
const CLIENT_INTERACTION_VALUES = ['http', 'chat_message', 'publish_event'] as const
const RATE_LIMIT_ALGORITHM_VALUES = optionValues(RATE_LIMIT_ALGORITHM_OPTIONS)
const CACHE_MODE_VALUES = optionValues(CACHE_MODE_OPTIONS)

export const CONFIG_FIELD_SPECS: readonly ConfigFieldSpec[] = [
  // --- Capacity (Scale tab) ---
  { key: 'memoryMb', kind: 'number', label: 'Memory per instance (MB)', group: 'capacity', families: 'core', min: 64, max: 262144, resource: true },
  { key: 'processingDelayMs', kind: 'number', label: 'Processing latency (ms)', group: 'capacity', families: 'core', min: 1, max: 10000 },
  { key: 'networkLatencyMs', kind: 'number', label: 'Network RTT overhead (ms)', group: 'capacity', families: 'core', min: 0, max: 500 },
  { key: 'maxThroughputRps', kind: 'number', label: 'Capacity per instance (req/s)', group: 'capacity', families: 'core', min: 10, max: 1000000 },
  { key: 'instances', kind: 'number', label: 'Instance count', group: 'capacity', families: 'core', min: 1, max: 128, resource: true },
  { key: 'autoscalingEnabled', kind: 'boolean', label: 'Horizontal autoscaling', group: 'capacity', families: 'core', resource: true },
  { key: 'maxInstances', kind: 'number', label: 'Autoscale max ceiling', group: 'capacity', families: 'core', min: 1, max: 256, resource: true },

  // --- Resilience / SLA tab ---
  { key: 'timeoutMs', kind: 'number', label: 'Request timeout (ms)', group: 'resilience', families: 'core', min: 50, max: 30000 },
  { key: 'retryCount', kind: 'number', label: 'Max retry attempts', group: 'resilience', families: 'core', min: 0, max: 5 },
  { key: 'circuitBreakerEnabled', kind: 'boolean', label: 'Circuit breaker', group: 'resilience', families: 'core' },
  { key: 'deadLetterEnabled', kind: 'boolean', label: 'Dead-letter queue', group: 'resilience', families: ['queue', 'automation'] },

  // --- Gateway archetype tab ---
  {
    key: 'routingAlgorithm',
    kind: 'enum',
    label: 'Backend selection algorithm',
    group: 'archetype',
    families: ['gateway'],
    types: ['load_balancer', 'aws_alb', 'kubernetes', 'aws_eks', 'service_mesh'],
    enumValues: optionValues(ROUTING_ALGO_OPTIONS),
  },
  {
    key: 'tlsTermination',
    kind: 'enum',
    label: 'TLS termination mode',
    group: 'archetype',
    families: ['gateway'],
    excludeTypes: ['rate_limiter'],
    enumValues: optionValues(TLS_MODE_OPTIONS),
  },
  {
    key: 'compressionEnabled',
    kind: 'boolean',
    label: 'Payload compression',
    group: 'archetype',
    families: ['gateway', 'compute', 'automation'],
  },
  {
    key: 'rateLimitRps',
    kind: 'number',
    label: 'Request limit (req/s)',
    group: 'archetype',
    families: ['gateway'],
    types: ['rate_limiter', 'api_gateway', 'aws_api_gateway'],
    min: 50,
    max: 1000000,
  },
  {
    key: 'rateLimitAlgorithm',
    kind: 'enum',
    label: 'Rate-limit algorithm',
    group: 'archetype',
    families: ['gateway'],
    types: ['rate_limiter'],
    enumValues: RATE_LIMIT_ALGORITHM_VALUES,
  },
  {
    key: 'rateLimitBurst',
    kind: 'number',
    label: 'Burst allowance (requests)',
    group: 'archetype',
    families: ['gateway'],
    types: ['rate_limiter'],
    min: 0,
    max: 1000000,
  },
  {
    key: 'blockedPaths',
    kind: 'text',
    label: 'Denied URL paths',
    group: 'archetype',
    families: ['gateway'],
    types: ['firewall', 'aws_waf'],
    maxLength: 2000,
  },

  // --- Database archetype tab ---
  {
    key: 'replicationMode',
    kind: 'enum',
    label: 'Replication & sharding topology',
    group: 'archetype',
    families: ['database'],
    enumValues: optionValues(REPLICATION_MODE_OPTIONS),
  },
  {
    key: 'tenantIsolationMode',
    kind: 'enum',
    label: 'Tenant data isolation',
    group: 'archetype',
    families: ['database'],
    enumValues: optionValues(TENANT_ISOLATION_OPTIONS),
  },
  { key: 'shardCount', kind: 'number', label: 'Shard count', group: 'archetype', families: ['database'], min: 1, max: 64 },
  {
    key: 'shardKeyStrategy',
    kind: 'enum',
    label: 'Shard key distribution',
    group: 'archetype',
    families: ['database'],
    enumValues: optionValues(SHARD_KEY_OPTIONS),
  },
  { key: 'connectionPoolSize', kind: 'number', label: 'Connection pool size', group: 'archetype', families: ['database'], min: 5, max: 5000 },
  { key: 'readWriteSplitPct', kind: 'number', label: 'Read offload to replicas (%)', group: 'archetype', families: ['database'], min: 0, max: 95 },
  { key: 'replicationLagMs', kind: 'number', label: 'Replica lag (ms)', group: 'archetype', families: ['database'], min: 0, max: 2000 },
  {
    key: 'indexingStrategy',
    kind: 'enum',
    label: 'Index & storage engine strategy',
    group: 'archetype',
    families: ['database'],
    enumValues: optionValues(INDEXING_STRATEGY_OPTIONS),
  },
  {
    key: 'consistencyMode',
    kind: 'enum',
    label: 'Read/write consistency level',
    group: 'archetype',
    families: ['database'],
    enumValues: optionValues(CONSISTENCY_MODE_OPTIONS),
  },

  // --- Queue archetype tab ---
  {
    key: 'queueBacking',
    kind: 'enum',
    label: 'Queue engine',
    group: 'archetype',
    families: ['queue'],
    enumValues: optionValues(QUEUE_BACKING_OPTIONS),
  },
  {
    key: 'deliveryMode',
    kind: 'enum',
    label: 'Delivery ordering',
    group: 'archetype',
    families: ['queue'],
    enumValues: optionValues(DELIVERY_MODE_OPTIONS),
  },
  { key: 'partitionCount', kind: 'number', label: 'Partitions / lanes', group: 'archetype', families: ['queue'], min: 1, max: 128 },
  { key: 'consumerConcurrency', kind: 'number', label: 'Worker threads per node', group: 'archetype', families: ['queue'], min: 1, max: 64 },
  { key: 'batchSize', kind: 'number', label: 'Batch size (items)', group: 'archetype', families: ['queue'], min: 1, max: 1000 },
  { key: 'maxQueueDepth', kind: 'number', label: 'Max queue depth', group: 'archetype', families: ['queue'], min: 50, max: 5000000 },
  {
    key: 'backpressurePolicy',
    kind: 'enum',
    label: 'Overflow backpressure policy',
    group: 'archetype',
    families: ['queue'],
    enumValues: optionValues(BACKPRESSURE_POLICY_OPTIONS),
  },

  // --- Cache archetype tab ---
  {
    key: 'cacheMode',
    kind: 'enum',
    label: 'Request cache behavior',
    group: 'archetype',
    families: ['cache'],
    enumValues: CACHE_MODE_VALUES,
  },
  {
    key: 'cacheWriteStrategy',
    kind: 'enum',
    label: 'Read/write sync strategy',
    group: 'archetype',
    families: ['cache'],
    enumValues: optionValues(CACHE_WRITE_STRATEGY_OPTIONS),
  },
  {
    key: 'evictionPolicy',
    kind: 'enum',
    label: 'Eviction strategy',
    group: 'archetype',
    families: ['cache'],
    enumValues: optionValues(EVICTION_POLICY_OPTIONS),
  },
  { key: 'cacheHitTargetPct', kind: 'number', label: 'Target hit rate (%)', group: 'archetype', families: ['cache'], min: 10, max: 99 },
  { key: 'cacheTtlSec', kind: 'number', label: 'Default TTL (sec)', group: 'archetype', families: ['cache'], min: 5, max: 86400 },

  // --- Compute / automation archetype tab ---
  {
    key: 'executionMode',
    kind: 'enum',
    label: 'Runtime execution & concurrency',
    group: 'archetype',
    families: ['compute', 'automation'],
    enumValues: optionValues(EXECUTION_MODE_OPTIONS),
  },
  { key: 'coldStartMs', kind: 'number', label: 'Cold start penalty (ms)', group: 'archetype', families: ['compute', 'automation'], min: 0, max: 10000 },
  { key: 'concurrencyLimit', kind: 'number', label: 'Max concurrency per unit', group: 'archetype', families: ['compute', 'automation'], min: 5, max: 5000 },

  // --- Runtime tab: shared toggle ---
  { key: 'enabled', kind: 'boolean', label: 'Component online', group: 'runtime', families: 'core', ai: false },

  // --- Runtime tab: server endpoint panel ---
  { key: 'ipAddress', kind: 'text', label: 'Private IP', group: 'runtime', families: 'core', maxLength: 64 },
  { key: 'listenPort', kind: 'number', label: 'Listen port', group: 'runtime', families: 'core', min: 1, max: 65535 },
  { key: 'routingWeight', kind: 'number', label: 'Load-balancer target weight', group: 'runtime', families: 'core', min: 1, max: 100 },
  { key: 'responseStatus', kind: 'number', label: 'HTTP response status', group: 'runtime', families: 'core', min: 100, max: 599, ai: false },
  { key: 'responseBody', kind: 'text', label: 'HTTP response body', group: 'runtime', families: 'core', maxLength: 4000, ai: false },

  // --- Runtime tab: client request panel (simulator-managed) ---
  { key: 'interactionMode', kind: 'enum', label: 'Client interaction mode', group: 'runtime', families: 'core', types: ['client'], enumValues: CLIENT_INTERACTION_VALUES, ai: false },
  { key: 'interactionTarget', kind: 'text', label: 'Message channel or event topic', group: 'runtime', families: 'core', types: ['client'], maxLength: 256, ai: false },
  { key: 'interactionPayload', kind: 'text', label: 'Message or event payload', group: 'runtime', families: 'core', types: ['client'], maxLength: 4000, ai: false },
  { key: 'tenantId', kind: 'text', label: 'Tenant ID', group: 'runtime', families: 'core', types: ['client'], maxLength: 256, ai: false },
  { key: 'httpMethod', kind: 'enum', label: 'HTTP method', group: 'runtime', families: 'core', types: ['client'], enumValues: HTTP_METHOD_VALUES, ai: false },
  { key: 'requestUrl', kind: 'text', label: 'Request URL', group: 'runtime', families: 'core', types: ['client'], maxLength: 2000, ai: false },
  { key: 'requestBody', kind: 'text', label: 'Request body', group: 'runtime', families: 'core', types: ['client'], maxLength: 4000, ai: false },
  { key: 'clientIpAddress', kind: 'text', label: 'Client source IP', group: 'runtime', families: 'core', types: ['client'], maxLength: 64, ai: false },
  { key: 'requestSequence', kind: 'number', label: 'Request sequence', group: 'runtime', families: 'core', types: ['client'], min: 0, max: 1000000000, ai: false },

  // --- Runtime tab: DNS panel (simulator-managed) ---
  { key: 'dnsRecords', kind: 'text', label: 'DNS A records', group: 'runtime', families: 'core', types: ['dns', 'aws_route53'], maxLength: 2000, ai: false },
]

/** Every field the AI may ever return across all component types (for the response schema). */
export const AI_CONFIG_FIELD_SPECS: readonly ConfigFieldSpec[] = CONFIG_FIELD_SPECS.filter(
  (spec) => spec.ai !== false,
)

/**
 * Components that do not process or scale the request path themselves: they
 * expose only their runtime panel (request / DNS / enabled toggle) and never
 * accept AI-generated config.
 */
export const PASSIVE_TYPES: ReadonlySet<ModuleType> = new Set<ModuleType>([
  'client',
  'dns',
  'aws_route53',
  'aws_vpc',
  'terraform',
  'cicd',
])

/** Passive types plus services whose archetype tab (sharding/execution) does not apply. */
const NO_ARCHETYPE_TYPES: ReadonlySet<ModuleType> = new Set<ModuleType>([
  ...PASSIVE_TYPES,
  'distributed_lock',
  'secrets_vault',
  'aws_secrets_manager',
  'feature_flags',
])

const ENDPOINT_PANEL_TYPES: ReadonlySet<ModuleType> = new Set<ModuleType>([
  'service',
  'api_gateway',
  'aws_api_gateway',
  'load_balancer',
  'aws_alb',
  'reverse_proxy',
  'nginx_ingress',
  'graphql_api',
  'grpc_gateway',
])

export type RuntimePanelKind = 'request' | 'dns' | 'endpoint' | 'basic'

export interface TypeConfigProfile {
  /** Scale tab: memory, capacity, instances, autoscaling. */
  capacity: boolean
  /**
   * CPU/RAM, instance count & autoscaling apply only to components that run
   * code or store data; request-handling components size capacity in req/s.
   */
  resources: boolean
  /** SLA tab: timeout, retries, circuit breaker, DLQ. */
  resilience: boolean
  /** Archetype tab: sharding / queue policy / cache policy / routing / execution. */
  archetype: boolean
  /** Which special panel the Runtime tab renders. */
  runtimePanel: RuntimePanelKind
}

export function getTypeConfigProfile(type: ModuleType): TypeConfigProfile {
  const archetype = getComponentArchetype(type)
  const passive = PASSIVE_TYPES.has(type)
  const runtimePanel: RuntimePanelKind =
    type === 'client'
      ? 'request'
      : type === 'dns' || type === 'aws_route53'
        ? 'dns'
        : archetype === 'compute' || ENDPOINT_PANEL_TYPES.has(type)
          ? 'endpoint'
          : 'basic'
  return {
    capacity: !passive,
    resources: !REQUEST_PATH_ONLY_TYPES.has(type),
    resilience: !passive,
    archetype: !NO_ARCHETYPE_TYPES.has(type),
    runtimePanel,
  }
}

function specAppliesToType(spec: ConfigFieldSpec, type: ModuleType): boolean {
  if (spec.types && !spec.types.includes(type)) return false
  if (spec.excludeTypes && spec.excludeTypes.includes(type)) return false
  return true
}

/** The config fields a given component type exposes in the inspector. */
export function getConfigFieldsForType(type: ModuleType): ConfigFieldSpec[] {
  const profile = getTypeConfigProfile(type)
  const archetype = getComponentArchetype(type)
  return CONFIG_FIELD_SPECS.filter((spec) => {
    if (!specAppliesToType(spec, type)) return false
    if (spec.resource && !profile.resources) return false
    if (spec.group === 'capacity') return profile.capacity
    if (spec.group === 'resilience') {
      if (!profile.resilience) return false
      return spec.families === 'core' || spec.families.includes(archetype)
    }
    if (spec.group === 'archetype') {
      if (!profile.archetype) return false
      return spec.families === 'core' || spec.families.includes(archetype)
    }
    // Runtime group: the enabled toggle is universal; endpoint/request/dns
    // fields follow the panel the Runtime tab renders.
    if (spec.key === 'enabled') return true
    if (spec.key === 'ipAddress' || spec.key === 'listenPort' || spec.key === 'routingWeight' || spec.key === 'responseStatus' || spec.key === 'responseBody') {
      return profile.runtimePanel === 'endpoint'
    }
    return specAppliesToType(spec, type)
  })
}

/**
 * The subset of fields the AI may return in a component's `config` object.
 * Simulator-managed values (client request, DNS records, response bodies,
 * enabled flag) are excluded so generated data cannot fight the hydrator.
 */
export function getAiConfigFieldsForType(type: ModuleType): ConfigFieldSpec[] {
  return getConfigFieldsForType(type).filter((spec) => spec.ai !== false)
}

/** Short per-component hint for the prompt catalog, e.g. "shared + queue family fields". */
export function getConfigFamilyHint(type: ModuleType): string {
  const fields = getAiConfigFieldsForType(type)
  if (fields.length === 0) return 'none (simulator-managed)'
  const archetype = getComponentArchetype(type)
  const hasFamilyFields = fields.some(
    (spec) => spec.group === 'archetype' && Array.isArray(spec.families) && spec.families.includes(archetype),
  )
  const hasEndpointFields = fields.some((spec) => spec.key === 'routingWeight')
  const parts = [hasFamilyFields ? `shared + ${archetype} family fields` : 'shared capacity/SLA fields']
  if (hasEndpointFields) parts.push('endpoint fields')
  return parts.join(' + ')
}

function describeSpec(spec: ConfigFieldSpec): string {
  const range =
    spec.kind === 'number'
      ? `${spec.min}..${spec.max}`
      : spec.kind === 'boolean'
        ? 'true|false'
        : spec.kind === 'enum'
          ? (spec.enumValues ?? []).join('|')
          : '"string"'
  let text = `${spec.key} ${range}`
  if (spec.types) text += ` (only ${spec.types.join(', ')})`
  if (spec.excludeTypes) text += ` (not ${spec.excludeTypes.join(', ')})`
  return text
}

/**
 * Prompt block describing exactly which config fields each component family
 * may return, with ranges and enum values, plus which components must never
 * carry config.
 */
export function buildAiConfigGuide(): string {
  const shared = CONFIG_FIELD_SPECS.filter(
    (spec) =>
      spec.ai !== false &&
      spec.group !== 'runtime' &&
      spec.families === 'core' &&
      !spec.resource,
  )
  const resource = CONFIG_FIELD_SPECS.filter(
    (spec) => spec.ai !== false && spec.group !== 'runtime' && spec.resource,
  )
  const resourceExcluded = [...REQUEST_PATH_ONLY_TYPES].filter(
    (type) => !PASSIVE_TYPES.has(type),
  )
  const familyOrder: ComponentConfigArchetype[] = ['queue', 'cache', 'database', 'gateway', 'compute', 'automation']
  const families = familyOrder
    .map((family) => {
      const fields = CONFIG_FIELD_SPECS.filter(
        (spec) =>
          spec.ai !== false &&
          spec.group !== 'runtime' &&
          Array.isArray(spec.families) &&
          spec.families.includes(family),
      )
      if (fields.length === 0) return null
      return `- ${family} family: ${fields.map(describeSpec).join(', ')}`
    })
    .filter((line): line is string => line !== null)
  const endpoint = CONFIG_FIELD_SPECS.filter((spec) => spec.ai !== false && spec.group === 'runtime')

  return `Component tuning: each component may include an optional "config" object using ONLY the fields listed for its family plus the shared fields below. Omit anything you do not need to change.
- shared fields (every tunable component): ${shared.map(describeSpec).join(', ')}
- resource fields — ONLY for components that run code or store data; NEVER for ${resourceExcluded.join(', ')} (they only handle requests, so they have no CPU/RAM or servers to size): ${resource.map(describeSpec).join(', ')}
${families.join('\n')}
- endpoint components (service, compute-family runtimes, api gateways, load balancers, reverse proxies): additionally ${endpoint.map(describeSpec).join(', ')}
- NEVER return config for: ${[...PASSIVE_TYPES].join(', ')} (the simulator manages them), and never return enabled, responseStatus, responseBody, httpMethod, requestUrl, requestBody, dnsRecords, or clientIpAddress for any component.`
}

/**
 * Clamps/validates a raw config object against an explicit field list.
 * Unknown keys and out-of-range values are dropped or clamped.
 */
export function sanitizeConfigWithSpecs(
  raw: unknown,
  fields: readonly ConfigFieldSpec[],
): ComponentRuntimeConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const source = raw as Record<string, unknown>
  const out: Record<string, unknown> = {}

  for (const spec of fields) {
    const key = spec.key as string
    const value = source[key]
    if (spec.kind === 'number') {
      if (typeof value === 'number' && Number.isFinite(value)) {
        const min = spec.min ?? Number.MIN_SAFE_INTEGER
        const max = spec.max ?? Number.MAX_SAFE_INTEGER
        out[key] = Math.max(min, Math.min(max, Math.round(value)))
      }
    } else if (spec.kind === 'boolean') {
      if (typeof value === 'boolean') out[key] = value
    } else if (spec.kind === 'enum') {
      if (typeof value === 'string' && (spec.enumValues ?? []).includes(value)) out[key] = value
    } else if (typeof value === 'string') {
      out[key] = value.slice(0, spec.maxLength ?? 2000)
    }
  }

  return Object.keys(out).length > 0 ? (out as ComponentRuntimeConfig) : undefined
}

/**
 * Sanitizes AI-returned component config: keeps only the fields the component
 * type actually exposes (never simulator-managed keys) and repairs invariants
 * the simulator depends on (autoscale ceiling, sharded minimum, FIFO batch,
 * timeout vs hop latency).
 */
export function sanitizeGeneratedConfig(
  type: ModuleType,
  raw: unknown,
): ComponentRuntimeConfig | undefined {
  const config = sanitizeConfigWithSpecs(raw, getAiConfigFieldsForType(type))
  if (!config) return undefined

  if (config.instances !== undefined && config.maxInstances !== undefined && config.maxInstances < config.instances) {
    config.maxInstances = Math.min(256, config.instances)
  }
  if (config.autoscalingEnabled && config.maxInstances !== undefined && config.instances !== undefined && config.maxInstances <= config.instances) {
    config.maxInstances = Math.min(256, config.instances + 2)
  }
  if (config.replicationMode === 'sharded_cluster' && (config.shardCount ?? 0) < 2) {
    config.shardCount = 2
  }
  if (config.deliveryMode === 'fifo_one_by_one') {
    config.batchSize = 1
  }

  // A timeout below the component's own hop latency instantly fails requests,
  // so raise it to a workable floor instead of accepting a broken design.
  const defaults = getConfigSchemaForModule(type).defaults
  const delayMs = config.processingDelayMs ?? defaults.processingDelayMs
  const networkMs = config.networkLatencyMs ?? defaults.networkLatencyMs
  const timeoutMs = config.timeoutMs ?? defaults.timeoutMs
  const timeoutFloor = Math.min(30000, Math.max(50, Math.ceil((delayMs + networkMs) * 2)))
  if (timeoutMs < timeoutFloor) {
    config.timeoutMs = timeoutFloor
  }

  return config
}
