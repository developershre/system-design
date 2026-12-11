import { useState } from 'react'
import { Gauge, Globe2, Layers3, Play, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  TENANT_ISOLATION_OPTIONS,
  TLS_MODE_OPTIONS,
  computeNodeCapabilities,
  getConfigSchemaForModule,
  summarizeNodeConfig,
  type SelectOption,
} from '@/features/system-design/catalog/lib/componentConfig'
import { getTypeConfigProfile } from '@/features/system-design/catalog/lib/componentFields'
import type { NodeTelemetry } from '@/features/system-design/simulation/lib/simulator'
import type {
  BackpressurePolicy,
  CacheEvictionPolicy,
  CacheWriteStrategy,
  CacheMode,
  ComponentRuntimeConfig,
  ConsistencyMode,
  DeliveryMode,
  DesignNode,
  ExecutionMode,
  HttpMethod,
  IndexingStrategy,
  QueueBacking,
  ReplicationMode,
  RoutingAlgorithm,
  RateLimitAlgorithm,
  ShardKeyStrategy,
  TlsTerminationMode,
  ClientInteractionMode,
  TenantIsolationMode,
} from '@/features/system-design/types'

interface ComponentConfigFormProps {
  node: DesignNode
  trafficRps: number
  telemetry?: NodeTelemetry
  onChangeConfig: (patch: ComponentRuntimeConfig | undefined) => void
  onSendRequest?: () => void
}

const HTTP_METHOD_OPTIONS: Array<SelectOption<HttpMethod>> = [
  { value: 'GET', label: 'GET', hint: 'Read a resource' },
  { value: 'POST', label: 'POST', hint: 'Create or submit data' },
  { value: 'PUT', label: 'PUT', hint: 'Replace a resource' },
  { value: 'PATCH', label: 'PATCH', hint: 'Partially update a resource' },
  { value: 'DELETE', label: 'DELETE', hint: 'Remove a resource' },
]

const CLIENT_INTERACTION_OPTIONS: Array<SelectOption<ClientInteractionMode>> = [
  { value: 'http', label: 'HTTP request', hint: 'Send a request and inspect the response path' },
  { value: 'chat_message', label: 'Chat message', hint: 'Send a message through chat services and queues' },
  { value: 'publish_event', label: 'Publish event', hint: 'Publish an event through the event pipeline' },
]

function clampNumeric(raw: string, min: number, max: number, fallback: number): number {
  if (raw.trim() === '') return fallback
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.min(max, Math.round(parsed)))
}

function NumberField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  disabled = false,
  onCommit,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  disabled?: boolean
  onCommit: (next: number) => void
}) {
  const [isFocused, setIsFocused] = useState(false)
  const [draft, setDraft] = useState(String(value))
  const displayValue = isFocused ? draft : String(value)

  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-[11px] font-medium text-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={displayValue}
        onFocus={() => {
          setIsFocused(true)
          setDraft(String(value))
        }}
        onChange={(e) => {
          const raw = e.target.value
          setDraft(raw)
          if (raw.trim() !== '') {
            const parsed = Number(raw)
            if (Number.isFinite(parsed)) {
              onCommit(Math.max(min, Math.min(max, Math.round(parsed))))
            }
          }
        }}
        onBlur={() => {
          setIsFocused(false)
          const clamped = clampNumeric(draft, min, max, value)
          setDraft(String(clamped))
          onCommit(clamped)
        }}
        className="h-8 font-mono text-xs"
      />
    </div>
  )
}

function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  disabled = false,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: Array<SelectOption<T>>
  disabled?: boolean
  onChange: (next: T) => void
}) {
  const activeOption = options.find((opt) => opt.value === value) ?? options[0]
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-[11px] font-medium text-foreground">
        {label}
      </Label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next) onChange(next as T)
        }}
      >
        <SelectTrigger id={id} className="h-8 w-full text-xs">
          <SelectValue>
            {(val: string) => options.find((opt) => opt.value === val)?.label ?? val}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              <div className="flex flex-col gap-0.5 text-left">
                <span className="text-xs font-medium">{opt.label}</span>
                <span className="text-[10px] text-muted-foreground">{opt.hint}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {activeOption && (
        <p className="text-[10px] leading-snug text-muted-foreground">
          {activeOption.hint}
        </p>
      )}
    </div>
  )
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string
  label: string
  hint: string
  checked: boolean
  onCheckedChange: (next: boolean) => void
}) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-start gap-2 rounded-md border border-border/60 bg-muted/25 px-2.5 py-2 transition-colors hover:bg-muted/45"
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(val) => onCheckedChange(Boolean(val))}
        className="mt-0.5"
      />
      <div className="space-y-0.5">
        <div className="text-[11px] leading-none font-medium text-foreground">{label}</div>
        <div className="text-[10px] leading-snug text-muted-foreground">{hint}</div>
      </div>
    </label>
  )
}

/**
 * Tabbed systems-engineering configuration form for controlling component latency,
 * horizontal sharding, partitioning, Little's Law pooling, autoscaling, and SLA resilience.
 */
export function ComponentConfigForm({
  node,
  trafficRps,
  telemetry,
  onChangeConfig,
  onSendRequest,
}: ComponentConfigFormProps) {
  const schema = getConfigSchemaForModule(node.type)
  const snap = computeNodeCapabilities(node, trafficRps)
  const cfg = snap.resolvedConfig
  const hasOverrides = Boolean(node.config && Object.keys(node.config).length > 0)

  const effectiveCapacity = telemetry?.effectiveCapacityRps ?? snap.effectiveCapacityRps
  const utilizationPct = telemetry?.utilizationPct ?? snap.utilizationPct
  const hopLatencyMs = telemetry?.hopLatencyMs ?? snap.hopLatencyMs
  const statusVariant =
    utilizationPct >= 95 ? 'destructive' : utilizationPct >= 75 ? 'secondary' : 'outline'

  const updatePatch = (patch: ComponentRuntimeConfig) => {
    onChangeConfig({
      ...(node.config ?? {}),
      ...patch,
    })
  }

  const archTabLabel =
    schema.archetype === 'database'
      ? 'Sharding'
      : schema.archetype === 'queue'
        ? 'Flow & Part.'
        : schema.archetype === 'cache'
          ? 'Policy'
          : schema.archetype === 'gateway'
            ? 'Routing'
            : 'Execution'

  const isSharded = cfg.replicationMode === 'sharded_cluster'
  const hasReplicas =
    cfg.replicationMode === 'primary_read_replica' || cfg.replicationMode === 'sharded_cluster'
  const timeoutTooTight = cfg.timeoutMs < hopLatencyMs * 1.15
  const isDns = node.type === 'dns' || node.type === 'aws_route53'
  const isLoadBalancer =
    node.type === 'load_balancer' || node.type === 'aws_alb' ||
    node.type === 'kubernetes' || node.type === 'aws_eks' ||
    node.type === 'service_mesh'
  const isRateLimiter = node.type === 'rate_limiter'
  const isFirewall = node.type === 'firewall' || node.type === 'aws_waf'

  // Only the tabs this component type actually supports: passive components
  // (client, DNS, IaC, VPC) expose just their runtime panel, never scaling.
  const profile = getTypeConfigProfile(node.type)
  const tabItems = [
    ...(profile.capacity
      ? [{ value: 'latency', label: 'Scale', icon: <Gauge className="size-3" /> }]
      : []),
    ...(profile.archetype
      ? [{ value: 'architecture', label: archTabLabel, icon: <Layers3 className="size-3" /> }]
      : []),
    ...(profile.resilience
      ? [{ value: 'resilience', label: 'SLA', icon: <ShieldCheck className="size-3" /> }]
      : []),
    { value: 'runtime', label: 'Runtime', icon: <Globe2 className="size-3" /> },
  ]
  const [selectedTab, setSelectedTab] = useState('latency')
  const activeTab = tabItems.some((tab) => tab.value === selectedTab)
    ? selectedTab
    : tabItems[tabItems.length - 1].value

  return (
    <Card size="sm" className="border-border/75 bg-card/80 shadow-none">
      <CardHeader className="gap-2 border-b border-border/60 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold">
              <SlidersHorizontal className="size-3.5 text-primary" />
              <span>{schema.title}</span>
            </CardTitle>
            <CardDescription className="text-[11px] leading-snug">
              {schema.subtitle}
            </CardDescription>
          </div>
          {hasOverrides && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-6 shrink-0 gap-1 px-1.5 text-[10px]"
              onClick={() => onChangeConfig(undefined)}
              title="Reset component parameters to archetype defaults"
            >
              <RotateCcw className="size-3" />
              Reset
            </Button>
          )}
        </div>

        {profile.capacity && (
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {schema.presets.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              variant="outline"
              size="xs"
              className="h-6 px-2 text-[10px] font-medium"
              onClick={() => updatePatch(preset.patch)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-3">
        {/* Live capacity, sharding & latency readout (capacity-bearing components only) */}
        {profile.capacity && (
        <div className="space-y-1 rounded-md border border-border/60 bg-muted/35 px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[10px] font-semibold text-foreground">
              {summarizeNodeConfig(node)}
            </span>
            <Badge variant={statusVariant} className="shrink-0 font-mono text-[10px]">
              {utilizationPct}% load
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
            <span>Cap {effectiveCapacity.toLocaleString()} rps</span>
            <span>·</span>
            <span>Hop {hopLatencyMs}ms</span>
            {schema.archetype === 'database' && (
              <>
                <span>·</span>
                <span>
                  Pool {snap.estimatedActiveConns}/{snap.poolCapacityConns}
                </span>
              </>
            )}
          </div>
        </div>
        )}

        <Tabs value={activeTab} onValueChange={setSelectedTab} className="w-full">
          {tabItems.length > 1 && (
            <TabsList
              className="grid h-7 w-full"
              style={{ gridTemplateColumns: `repeat(${tabItems.length}, minmax(0, 1fr))` }}
            >
              {tabItems.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value} className="gap-1 text-[10px]">
                  {tab.icon}
                  <span>{tab.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          )}

          {/* TAB 1: Latency, Network RTT, Memory & Autoscaling */}
          {profile.capacity && (
          <TabsContent value="latency" className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <NumberField
                id={`cfg-mem-${node.id}`}
                label={schema.memoryLabel}
                value={cfg.memoryMb}
                min={64}
                max={262144}
                step={128}
                onCommit={(memoryMb) => updatePatch({ memoryMb })}
              />
              <NumberField
                id={`cfg-delay-${node.id}`}
                label={schema.delayLabel}
                value={cfg.processingDelayMs}
                min={1}
                max={10000}
                onCommit={(processingDelayMs) => updatePatch({ processingDelayMs })}
              />
              <NumberField
                id={`cfg-rtt-${node.id}`}
                label="Network RTT Overhead (ms)"
                value={cfg.networkLatencyMs}
                min={0}
                max={500}
                onCommit={(networkLatencyMs) => updatePatch({ networkLatencyMs })}
              />
              <NumberField
                id={`cfg-rps-${node.id}`}
                label={schema.throughputLabel}
                value={cfg.maxThroughputRps}
                min={10}
                max={1000000}
                step={100}
                onCommit={(maxThroughputRps) => updatePatch({ maxThroughputRps })}
              />
              <NumberField
                id={`cfg-inst-${node.id}`}
                label={schema.instancesLabel}
                value={cfg.instances}
                min={1}
                max={128}
                onCommit={(instances) => updatePatch({ instances })}
              />
              {cfg.autoscalingEnabled && (
                <NumberField
                  id={`cfg-max-inst-${node.id}`}
                  label="Autoscale Max Ceiling"
                  value={cfg.maxInstances}
                  min={cfg.instances}
                  max={256}
                  onCommit={(maxInstances) => updatePatch({ maxInstances })}
                />
              )}
            </div>

            <ToggleRow
              id={`cfg-autoscale-${node.id}`}
              label="Dynamic Horizontal Autoscaling (HPA)"
              hint={
                cfg.autoscalingEnabled
                  ? `Scales automatically from ${cfg.instances} up to ${cfg.maxInstances} units during load spikes.`
                  : 'Fixed static node count — enable to absorb traffic bursts.'
              }
              checked={cfg.autoscalingEnabled}
              onCheckedChange={(autoscalingEnabled) =>
                updatePatch({
                  autoscalingEnabled,
                  maxInstances: Math.max(cfg.instances + 2, cfg.maxInstances),
                })
              }
            />
          </TabsContent>
          )}

          {/* TAB 2: Sharding / Queue Partitioning / Cache Policy / Routing / Execution */}
          {profile.archetype && (
          <TabsContent value="architecture" className="mt-2.5 space-y-2.5">
            {schema.archetype === 'database' && (
              <>
                <SelectField<TenantIsolationMode>
                  id={`cfg-db-tenant-isolation-${node.id}`}
                  label="Tenant data isolation"
                  value={cfg.tenantIsolationMode ?? 'none'}
                  options={TENANT_ISOLATION_OPTIONS}
                  onChange={(tenantIsolationMode) =>
                    updatePatch({ tenantIsolationMode })
                  }
                />
                <SelectField<ReplicationMode>
                  id={`cfg-db-rep-${node.id}`}
                  label="Replication & Sharding Topology"
                  value={cfg.replicationMode ?? 'single_primary'}
                  options={REPLICATION_MODE_OPTIONS}
                  onChange={(replicationMode) =>
                    updatePatch({
                      replicationMode,
                      shardCount:
                        replicationMode === 'sharded_cluster'
                          ? Math.max(2, cfg.shardCount ?? 4)
                          : 1,
                    })
                  }
                />

                {isSharded && (
                  <div className="space-y-2 rounded-md border border-primary/25 bg-primary/5 p-2">
                    <div className="grid grid-cols-2 gap-2">
                      <NumberField
                        id={`cfg-db-shards-${node.id}`}
                        label="Shard Count (N)"
                        value={cfg.shardCount ?? 4}
                        min={2}
                        max={64}
                        onCommit={(shardCount) => updatePatch({ shardCount })}
                      />
                      <NumberField
                        id={`cfg-db-pool-${node.id}`}
                        label="Pool / Shard (Conns)"
                        value={cfg.connectionPoolSize ?? 200}
                        min={5}
                        max={5000}
                        step={25}
                        onCommit={(connectionPoolSize) => updatePatch({ connectionPoolSize })}
                      />
                    </div>
                    <SelectField<ShardKeyStrategy>
                      id={`cfg-db-shardkey-${node.id}`}
                      label="Shard Key Distribution"
                      value={cfg.shardKeyStrategy ?? 'consistent_hash'}
                      options={SHARD_KEY_OPTIONS}
                      onChange={(shardKeyStrategy) => updatePatch({ shardKeyStrategy })}
                    />
                    <div className="font-mono text-[10px] text-foreground/80">
                      Effective Shards: {snap.effectiveShards} · Skew Factor: {snap.shardSkewFactor}× · Total Pool: {snap.poolCapacityConns} conns
                    </div>
                  </div>
                )}

                {!isSharded && (
                  <NumberField
                    id={`cfg-db-pool-single-${node.id}`}
                    label="Connection Pool Size (Max Conns)"
                    value={cfg.connectionPoolSize ?? 200}
                    min={5}
                    max={5000}
                    step={25}
                    onCommit={(connectionPoolSize) => updatePatch({ connectionPoolSize })}
                  />
                )}

                {hasReplicas && (
                  <div className="grid grid-cols-2 gap-2">
                    <NumberField
                      id={`cfg-db-rw-${node.id}`}
                      label="Read Offload to Replicas (%)"
                      value={cfg.readWriteSplitPct ?? 70}
                      min={0}
                      max={95}
                      step={5}
                      onCommit={(readWriteSplitPct) => updatePatch({ readWriteSplitPct })}
                    />
                    <NumberField
                      id={`cfg-db-lag-${node.id}`}
                      label="Replica Lag (ms)"
                      value={cfg.replicationLagMs ?? 25}
                      min={0}
                      max={2000}
                      step={5}
                      onCommit={(replicationLagMs) => updatePatch({ replicationLagMs })}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2">
                  <SelectField<IndexingStrategy>
                    id={`cfg-db-idx-${node.id}`}
                    label="Index & Storage Engine Strategy"
                    value={cfg.indexingStrategy ?? 'btree_standard'}
                    options={INDEXING_STRATEGY_OPTIONS}
                    onChange={(indexingStrategy) => updatePatch({ indexingStrategy })}
                  />
                  <SelectField<ConsistencyMode>
                    id={`cfg-db-cons-${node.id}`}
                    label="Read/Write Consistency Level"
                    value={cfg.consistencyMode ?? 'strong_acid'}
                    options={CONSISTENCY_MODE_OPTIONS}
                    onChange={(consistencyMode) => updatePatch({ consistencyMode })}
                  />
                </div>
              </>
            )}

            {schema.archetype === 'queue' && (
              <>
                <SelectField<QueueBacking>
                  id={`cfg-q-backing-${node.id}`}
                  label="How Queue Is Created (Engine)"
                  value={cfg.queueBacking ?? 'disk_wal'}
                  options={QUEUE_BACKING_OPTIONS}
                  onChange={(queueBacking) => updatePatch({ queueBacking })}
                />
                <SelectField<DeliveryMode>
                  id={`cfg-q-delivery-${node.id}`}
                  label="How Data Travels (Ordering)"
                  value={cfg.deliveryMode ?? 'fifo_one_by_one'}
                  options={DELIVERY_MODE_OPTIONS}
                  onChange={(deliveryMode) =>
                    updatePatch({
                      deliveryMode,
                      batchSize: deliveryMode === 'fifo_one_by_one' ? 1 : (cfg.batchSize ?? 10),
                    })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    id={`cfg-q-parts-${node.id}`}
                    label="Partitions / Lanes"
                    value={cfg.partitionCount ?? cfg.instances}
                    min={1}
                    max={128}
                    onCommit={(partitionCount) => updatePatch({ partitionCount })}
                  />
                  <NumberField
                    id={`cfg-q-conc-${node.id}`}
                    label="Worker Threads / Node"
                    value={cfg.consumerConcurrency ?? 4}
                    min={1}
                    max={64}
                    onCommit={(consumerConcurrency) => updatePatch({ consumerConcurrency })}
                  />
                  <NumberField
                    id={`cfg-q-batch-${node.id}`}
                    label="Batch Size (items)"
                    value={cfg.deliveryMode === 'fifo_one_by_one' ? 1 : (cfg.batchSize ?? 1)}
                    min={1}
                    max={1000}
                    disabled={cfg.deliveryMode === 'fifo_one_by_one'}
                    onCommit={(batchSize) => updatePatch({ batchSize })}
                  />
                  <NumberField
                    id={`cfg-q-depth-${node.id}`}
                    label="Max Queue Depth"
                    value={cfg.maxQueueDepth ?? 25000}
                    min={50}
                    max={5000000}
                    step={500}
                    onCommit={(maxQueueDepth) => updatePatch({ maxQueueDepth })}
                  />
                </div>
                <SelectField<BackpressurePolicy>
                  id={`cfg-q-bp-${node.id}`}
                  label="Overflow Backpressure Policy"
                  value={cfg.backpressurePolicy ?? 'shed_429'}
                  options={BACKPRESSURE_POLICY_OPTIONS}
                  onChange={(backpressurePolicy) => updatePatch({ backpressurePolicy })}
                />
              </>
            )}

            {schema.archetype === 'cache' && (
              <>
                <SelectField<CacheMode>
                  id={`cfg-cache-mode-${node.id}`}
                  label="Request Cache Behavior"
                  value={cfg.cacheMode ?? 'probabilistic'}
                  options={CACHE_MODE_OPTIONS}
                  onChange={(cacheMode) => updatePatch({ cacheMode })}
                />
                <SelectField<CacheWriteStrategy>
                  id={`cfg-cache-write-${node.id}`}
                  label="Read / Write Sync Strategy"
                  value={cfg.cacheWriteStrategy ?? 'cache_aside'}
                  options={CACHE_WRITE_STRATEGY_OPTIONS}
                  onChange={(cacheWriteStrategy) => updatePatch({ cacheWriteStrategy })}
                />
                <SelectField<CacheEvictionPolicy>
                  id={`cfg-cache-evict-${node.id}`}
                  label="Eviction Strategy"
                  value={cfg.evictionPolicy ?? 'lru'}
                  options={EVICTION_POLICY_OPTIONS}
                  onChange={(evictionPolicy) => updatePatch({ evictionPolicy })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    id={`cfg-cache-hit-${node.id}`}
                    label="Target Hit Rate (%)"
                    value={cfg.cacheHitTargetPct ?? 82}
                    min={10}
                    max={99}
                    onCommit={(cacheHitTargetPct) => updatePatch({ cacheHitTargetPct })}
                  />
                  <NumberField
                    id={`cfg-cache-ttl-${node.id}`}
                    label="Default TTL (sec)"
                    value={cfg.cacheTtlSec ?? 300}
                    min={5}
                    max={86400}
                    step={30}
                    onCommit={(cacheTtlSec) => updatePatch({ cacheTtlSec })}
                  />
                </div>
              </>
            )}

            {schema.archetype === 'gateway' && (
              <>
                {isLoadBalancer && (
                  <SelectField<RoutingAlgorithm>
                    id={`cfg-gw-route-${node.id}`}
                    label="Backend Selection Algorithm"
                    value={cfg.routingAlgorithm ?? 'round_robin'}
                    options={ROUTING_ALGO_OPTIONS}
                    onChange={(routingAlgorithm) => updatePatch({ routingAlgorithm })}
                  />
                )}
                {!isRateLimiter && (
                  <SelectField<TlsTerminationMode>
                    id={`cfg-gw-tls-${node.id}`}
                    label="TLS / Security Termination"
                    value={cfg.tlsTermination ?? 'edge_tls'}
                    options={TLS_MODE_OPTIONS}
                    onChange={(tlsTermination) => updatePatch({ tlsTermination })}
                  />
                )}
                {(isRateLimiter || node.type === 'api_gateway' || node.type === 'aws_api_gateway') && (
                  <>
                    <NumberField
                      id={`cfg-gw-rate-${node.id}`}
                      label="Request Limit (req/s)"
                      value={cfg.rateLimitRps ?? cfg.maxThroughputRps}
                      min={1}
                      max={1000000}
                      step={250}
                      onCommit={(rateLimitRps) => updatePatch({ rateLimitRps })}
                    />
                    {isRateLimiter && (
                      <>
                        <SelectField<RateLimitAlgorithm>
                          id={`cfg-rate-algorithm-${node.id}`}
                          label="Quota Algorithm"
                          value={cfg.rateLimitAlgorithm ?? 'token_bucket'}
                          options={RATE_LIMIT_ALGORITHM_OPTIONS}
                          onChange={(rateLimitAlgorithm) => updatePatch({ rateLimitAlgorithm })}
                        />
                        <NumberField
                          id={`cfg-rate-burst-${node.id}`}
                          label="Burst Allowance (requests)"
                          value={cfg.rateLimitBurst ?? 100}
                          min={0}
                          max={1000000}
                          step={10}
                          onCommit={(rateLimitBurst) => updatePatch({ rateLimitBurst })}
                        />
                      </>
                    )}
                  </>
                )}
                {isFirewall && (
                  <div className="space-y-1">
                    <Label htmlFor={`cfg-blocked-paths-${node.id}`} className="text-[11px]">
                      Denied URL paths
                    </Label>
                    <Textarea
                      id={`cfg-blocked-paths-${node.id}`}
                      value={cfg.blockedPaths ?? ''}
                      onChange={(event) => updatePatch({ blockedPaths: event.target.value })}
                      placeholder={'/admin\n/private'}
                      rows={3}
                      className="resize-y font-mono text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      One path or path prefix per line; matching requests receive HTTP 403.
                    </p>
                  </div>
                )}
                <ToggleRow
                  id={`cfg-gw-gzip-${node.id}`}
                  label="Payload Compression (Brotli / Gzip)"
                  hint="Cuts network transfer latency by ~16% across large JSON payloads."
                  checked={Boolean(cfg.compressionEnabled)}
                  onCheckedChange={(compressionEnabled) => updatePatch({ compressionEnabled })}
                />
              </>
            )}

            {(schema.archetype === 'compute' || schema.archetype === 'automation') && (
              <>
                <SelectField<ExecutionMode>
                  id={`cfg-exec-mode-${node.id}`}
                  label="Runtime Execution & Concurrency"
                  value={cfg.executionMode ?? 'async_non_blocking'}
                  options={EXECUTION_MODE_OPTIONS}
                  onChange={(executionMode) => updatePatch({ executionMode })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    id={`cfg-cold-start-${node.id}`}
                    label="Cold Start Penalty (ms)"
                    value={cfg.coldStartMs ?? 0}
                    min={0}
                    max={10000}
                    step={10}
                    onCommit={(coldStartMs) => updatePatch({ coldStartMs })}
                  />
                  <NumberField
                    id={`cfg-conc-limit-${node.id}`}
                    label="Max Concurrency / Unit"
                    value={cfg.concurrencyLimit ?? 150}
                    min={5}
                    max={5000}
                    step={25}
                    onCommit={(concurrencyLimit) => updatePatch({ concurrencyLimit })}
                  />
                </div>
                <ToggleRow
                  id={`cfg-comp-gzip-${node.id}`}
                  label="Response Compression & Keep-Alive Pool"
                  hint="Reduces wire serialization overhead (~10% latency gain)."
                  checked={Boolean(cfg.compressionEnabled)}
                  onCheckedChange={(compressionEnabled) => updatePatch({ compressionEnabled })}
                />
              </>
            )}
          </TabsContent>
          )}

          {/* TAB 3: SLA, Timeouts, Retries, Circuit Breaker & DLQ */}
          {profile.resilience && (
          <TabsContent value="resilience" className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <NumberField
                id={`cfg-timeout-${node.id}`}
                label="Request Timeout (ms)"
                value={cfg.timeoutMs}
                min={50}
                max={30000}
                step={50}
                onCommit={(timeoutMs) => updatePatch({ timeoutMs })}
              />
              <NumberField
                id={`cfg-retries-${node.id}`}
                label="Max Retry Attempts"
                value={cfg.retryCount}
                min={0}
                max={5}
                onCommit={(retryCount) => updatePatch({ retryCount })}
              />
            </div>

            <ToggleRow
              id={`cfg-cb-${node.id}`}
              label="Circuit Breaker & Fail-Fast"
              hint="Stops retry storms from amplifying downstream bottlenecks during outages."
              checked={cfg.circuitBreakerEnabled}
              onCheckedChange={(circuitBreakerEnabled) => updatePatch({ circuitBreakerEnabled })}
            />

            {(schema.archetype === 'queue' || schema.archetype === 'automation') && (
              <ToggleRow
                id={`cfg-dlq-${node.id}`}
                label="Dead-Letter Queue (DLQ) Isolation"
                hint="Moves poisoned payloads after retries instead of blocking FIFO lanes."
                checked={Boolean(cfg.deadLetterEnabled)}
                onCheckedChange={(deadLetterEnabled) => updatePatch({ deadLetterEnabled })}
              />
            )}

            <Separator />

            <div className="rounded-md border border-border/60 bg-muted/30 p-2 text-[10px] leading-snug text-muted-foreground">
              <div className="mb-0.5 font-semibold text-foreground">SLA Sanity Check</div>
              {timeoutTooTight ? (
                <span className="text-amber-600 dark:text-amber-400">
                  Timeout ({cfg.timeoutMs}ms) is too tight for hop latency ({hopLatencyMs}ms). Raise timeout above {Math.round(hopLatencyMs * 2)}ms.
                </span>
              ) : (
                <span>
                  Healthy headroom: {cfg.timeoutMs}ms timeout vs {hopLatencyMs}ms hop ·{' '}
                  {cfg.circuitBreakerEnabled ? 'Protected by circuit breaker.' : 'Consider enabling circuit breaker at high RPS.'}
                </span>
              )}
            </div>
          </TabsContent>
          )}

          <TabsContent value="runtime" className="mt-3 space-y-4">
            <ToggleRow
              id={`cfg-enabled-${node.id}`}
              label="Component is online"
              hint={
                cfg.enabled
                  ? 'Requests can enter and pass through this component.'
                  : 'Offline components reject the request and stop downstream processing.'
              }
              checked={cfg.enabled ?? true}
              onCheckedChange={(enabled) => updatePatch({ enabled })}
            />

            {node.type === 'client' && (
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3">
                <div className="text-[11px] font-semibold text-foreground">
                  Send a simulated interaction
                </div>
                <SelectField<ClientInteractionMode>
                  id={`cfg-client-interaction-${node.id}`}
                  label="Interaction"
                  value={cfg.interactionMode ?? 'http'}
                  options={CLIENT_INTERACTION_OPTIONS}
                  onChange={(interactionMode) => updatePatch({ interactionMode })}
                />
                {cfg.interactionMode === 'chat_message' ||
                cfg.interactionMode === 'publish_event' ? (
                  <>
                    <div className="space-y-1">
                      <Label htmlFor={`cfg-interaction-target-${node.id}`} className="text-[11px]">
                        {cfg.interactionMode === 'chat_message' ? 'Channel or conversation' : 'Event topic'}
                      </Label>
                      <Input
                        id={`cfg-interaction-target-${node.id}`}
                        value={cfg.interactionTarget ?? ''}
                        onChange={(event) =>
                          updatePatch({ interactionTarget: event.target.value })
                        }
                        placeholder={cfg.interactionMode === 'chat_message' ? '#general' : 'chat.message.created'}
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`cfg-interaction-payload-${node.id}`} className="text-[11px]">
                        {cfg.interactionMode === 'chat_message' ? 'Message' : 'Event payload'}
                      </Label>
                      <Textarea
                        id={`cfg-interaction-payload-${node.id}`}
                        value={cfg.interactionPayload ?? ''}
                        onChange={(event) =>
                          updatePatch({ interactionPayload: event.target.value })
                        }
                        placeholder={cfg.interactionMode === 'chat_message' ? 'Hello from the simulator' : '{"roomId":"room-42","text":"Hello"}'}
                        rows={3}
                        className="resize-y font-mono text-xs"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <SelectField<HttpMethod>
                      id={`cfg-http-method-${node.id}`}
                      label="Method"
                      value={cfg.httpMethod ?? 'GET'}
                      options={HTTP_METHOD_OPTIONS}
                      onChange={(httpMethod) => updatePatch({ httpMethod })}
                    />
                    <div className="space-y-1">
                      <Label htmlFor={`cfg-request-url-${node.id}`} className="text-[11px]">
                        Request URL
                      </Label>
                      <Input
                        id={`cfg-request-url-${node.id}`}
                        value={cfg.requestUrl ?? ''}
                        onChange={(event) =>
                          updatePatch({ requestUrl: event.target.value })
                        }
                        placeholder="http://api.local/users"
                        className="h-8 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`cfg-request-body-${node.id}`} className="text-[11px]">
                        Request body
                      </Label>
                      <Textarea
                        id={`cfg-request-body-${node.id}`}
                        value={cfg.requestBody ?? ''}
                        onChange={(event) =>
                          updatePatch({ requestBody: event.target.value })
                        }
                        placeholder='{"name":"Ada"}'
                        rows={3}
                        className="resize-y font-mono text-xs"
                      />
                    </div>
                  </>
                )}
                <div className="space-y-1">
                  <Label htmlFor={`cfg-client-ip-${node.id}`} className="text-[11px]">
                    Client source IP
                  </Label>
                  <Input
                    id={`cfg-client-ip-${node.id}`}
                    value={cfg.clientIpAddress ?? '203.0.113.10'}
                    onChange={(event) =>
                      updatePatch({ clientIpAddress: event.target.value })
                    }
                    placeholder="203.0.113.10"
                    className="h-8 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`cfg-tenant-id-${node.id}`} className="text-[11px]">
                    Tenant ID (optional)
                  </Label>
                  <Input
                    id={`cfg-tenant-id-${node.id}`}
                    value={cfg.tenantId ?? ''}
                    onChange={(event) => updatePatch({ tenantId: event.target.value })}
                    placeholder="tenant-acme"
                    className="h-8 font-mono text-xs"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={!cfg.enabled}
                  onClick={onSendRequest}
                  className="w-full gap-2"
                >
                  <Play className="size-3.5" />
                  {cfg.interactionMode === 'chat_message'
                    ? 'Send Chat Message'
                    : cfg.interactionMode === 'publish_event'
                      ? 'Publish Event'
                      : (cfg.httpMethod ?? 'GET') === 'GET'
                        ? 'Fetch HTTP Response'
                        : 'Send HTTP Request'}
                </Button>
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Simulates the request through connected services. Parallel
                  service branches are combined, and streaming services return
                  incremental chunks. No external network request is made.
                </p>
              </div>
            )}

            {isDns && (
              <div className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3">
                <div className="text-[11px] font-semibold text-foreground">
                  DNS A records
                </div>
                <p className="text-[10px] leading-relaxed text-muted-foreground">
                  Register one host per line as <code>hostname=IPv4</code>.
                </p>
                <Textarea
                  aria-label="DNS records"
                  value={cfg.dnsRecords ?? ''}
                  onChange={(event) =>
                    updatePatch({ dnsRecords: event.target.value })
                  }
                  placeholder={'api.local=10.0.0.10\nstatic.local=10.0.0.20'}
                  rows={4}
                  className="resize-y font-mono text-xs"
                />
              </div>
            )}

            {profile.runtimePanel === 'endpoint' && (
              <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3">
                <div className="text-[11px] font-semibold text-foreground">
                  Server endpoint and response
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor={`cfg-ip-${node.id}`} className="text-[11px]">
                      Private IP
                    </Label>
                    <Input
                      id={`cfg-ip-${node.id}`}
                      value={cfg.ipAddress ?? ''}
                      onChange={(event) =>
                        updatePatch({ ipAddress: event.target.value })
                      }
                      placeholder="10.0.0.10"
                      className="h-8 font-mono text-xs"
                    />
                  </div>
                  <NumberField
                    id={`cfg-routing-weight-${node.id}`}
                    label="Load-balancer target weight"
                    value={cfg.routingWeight ?? 1}
                    min={1}
                    max={100}
                    onCommit={(routingWeight) => updatePatch({ routingWeight })}
                  />
                  <NumberField
                    id={`cfg-port-${node.id}`}
                    label="Listen port"
                    value={cfg.listenPort ?? 3000}
                    min={1}
                    max={65535}
                    onCommit={(listenPort) => updatePatch({ listenPort })}
                  />
                </div>
                <NumberField
                  id={`cfg-response-status-${node.id}`}
                  label="HTTP response status"
                  value={cfg.responseStatus ?? 200}
                  min={100}
                  max={599}
                  onCommit={(responseStatus) => updatePatch({ responseStatus })}
                />
                <div className="space-y-1">
                  <Label htmlFor={`cfg-response-body-${node.id}`} className="text-[11px]">
                    Response body
                  </Label>
                  <Textarea
                    id={`cfg-response-body-${node.id}`}
                    value={cfg.responseBody ?? '{"ok":true}'}
                    onChange={(event) =>
                      updatePatch({ responseBody: event.target.value })
                    }
                    rows={3}
                    className="resize-y font-mono text-xs"
                  />
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
