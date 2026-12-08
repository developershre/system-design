import { useState } from 'react'
import { Gauge, Layers3, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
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
  CACHE_WRITE_STRATEGY_OPTIONS,
  CONSISTENCY_MODE_OPTIONS,
  DELIVERY_MODE_OPTIONS,
  EVICTION_POLICY_OPTIONS,
  EXECUTION_MODE_OPTIONS,
  INDEXING_STRATEGY_OPTIONS,
  QUEUE_BACKING_OPTIONS,
  REPLICATION_MODE_OPTIONS,
  ROUTING_ALGO_OPTIONS,
  SHARD_KEY_OPTIONS,
  TLS_MODE_OPTIONS,
  computeNodeCapabilities,
  getConfigSchemaForModule,
  summarizeNodeConfig,
  type SelectOption,
} from '@/features/system-design/catalog/lib/componentConfig'
import type { NodeTelemetry } from '@/features/system-design/simulation/lib/simulator'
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
  QueueBacking,
  ReplicationMode,
  RoutingAlgorithm,
  ShardKeyStrategy,
  TlsTerminationMode,
} from '@/types/design'

interface ComponentConfigFormProps {
  node: DesignNode
  trafficRps: number
  telemetry?: NodeTelemetry
  onChangeConfig: (patch: ComponentRuntimeConfig | undefined) => void
}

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

  return (
    <Card size="sm" className="border-border/75 bg-card/80 shadow-none">
      <CardHeader className="gap-1.5 border-b border-border/60 pb-2.5">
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
      </CardHeader>

      <CardContent className="space-y-3 pt-2.5">
        {/* Live capacity, sharding & latency readout */}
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

        <Tabs defaultValue="latency" className="w-full">
          <TabsList className="grid h-7 w-full grid-cols-3">
            <TabsTrigger value="latency" className="gap-1 text-[10px]">
              <Gauge className="size-3" />
              <span>Scale</span>
            </TabsTrigger>
            <TabsTrigger value="architecture" className="gap-1 text-[10px]">
              <Layers3 className="size-3" />
              <span>{archTabLabel}</span>
            </TabsTrigger>
            <TabsTrigger value="resilience" className="gap-1 text-[10px]">
              <ShieldCheck className="size-3" />
              <span>SLA</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Latency, Network RTT, Memory & Autoscaling */}
          <TabsContent value="latency" className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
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

          {/* TAB 2: Sharding / Queue Partitioning / Cache Policy / Routing / Execution */}
          <TabsContent value="architecture" className="mt-2.5 space-y-2.5">
            {schema.archetype === 'database' && (
              <>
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
                <SelectField<RoutingAlgorithm>
                  id={`cfg-gw-route-${node.id}`}
                  label="Load Balancing Algorithm"
                  value={cfg.routingAlgorithm ?? 'round_robin'}
                  options={ROUTING_ALGO_OPTIONS}
                  onChange={(routingAlgorithm) => updatePatch({ routingAlgorithm })}
                />
                <SelectField<TlsTerminationMode>
                  id={`cfg-gw-tls-${node.id}`}
                  label="TLS / Security Termination"
                  value={cfg.tlsTermination ?? 'edge_tls'}
                  options={TLS_MODE_OPTIONS}
                  onChange={(tlsTermination) => updatePatch({ tlsTermination })}
                />
                <NumberField
                  id={`cfg-gw-rate-${node.id}`}
                  label="Per-Node Rate Limit (req/s)"
                  value={cfg.rateLimitRps ?? cfg.maxThroughputRps}
                  min={50}
                  max={1000000}
                  step={250}
                  onCommit={(rateLimitRps) => updatePatch({ rateLimitRps })}
                />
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

          {/* TAB 3: SLA, Timeouts, Retries, Circuit Breaker & DLQ */}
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
        </Tabs>
      </CardContent>
    </Card>
  )
}
