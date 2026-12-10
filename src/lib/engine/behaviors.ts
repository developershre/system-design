import type { ModuleType } from '@/features/system-design/types'

/**
 * Behavior families — every palette type maps to exactly one family.
 * The family decides how a node queues, processes, fails and reports;
 * the spec gives it concrete numbers so two different components never
 * behave identically.
 */
export type BehaviorFamily =
  | 'entry' // traffic sources (client, webhook)
  | 'edge' // DNS / CDN / firewall / proxy / VPC pass-through
  | 'gateway' // LB, API gateway, GraphQL, mesh, websocket
  | 'auth' // auth, vault, feature flags
  | 'compute' // services, containers, VMs, lambdas
  | 'worker' // background job processors, RPA bots
  | 'scheduler' // cron, n8n, Zapier, Temporal, Airflow, CI/CD
  | 'queue' // buffers: queue, SQS, event stream
  | 'cache' // read-through caches with hit/miss split
  | 'database' // SQL / NoSQL / DW / vector / graph stores
  | 'storage' // object storage
  | 'search' // search engine
  | 'payment' // external payment provider
  | 'notification' // email / push / SMS fan-out
  | 'ai' // LLM agents
  | 'observability' // monitoring, audit log

export interface BehaviorSpec {
  family: BehaviorFamily
  /** Requests this node can process per second, per replica. */
  capacityRps: number
  /** Base service time in milliseconds (before queueing delay). */
  latencyMs: number
  /** Max pending requests before the node starts shedding. */
  buffer: number
  /** Baseline failure probability per request (0–1). */
  errorRate?: number
  /** Fraction of traffic that terminates here (cache/CDN hit serves the response). */
  terminalHitRate?: number
  /** Hit rate only reduces latency (session/auth caches) without ending the flow. */
  fastHitRate?: number
  /** Autoscaling bounds for elastic compute. */
  autoscale?: { min: number; max: number }
  /** Simulated dispatch interval for schedulers (ms) and jobs per fire. */
  schedule?: { intervalMs: number; batch: number }
  /** Queue-style nodes drain at their own rate and hold a deep buffer. */
  deepBuffer?: boolean
}

/**
 * Concrete numbers per module type. Capacities are tuned so that a naive
 * design bottlenecks at a few thousand req/s and each component added
 * (cache, LB, replicas, queue) visibly relieves pressure downstream.
 */
export const BEHAVIORS: Record<ModuleType, BehaviorSpec> = {
  // --- Entry ------------------------------------------------------------
  client: { family: 'entry', capacityRps: 1_000_000, latencyMs: 5, buffer: 2_000 },
  webhook: { family: 'entry', capacityRps: 10_000, latencyMs: 10, buffer: 2_000 },

  // --- Edge / perimeter -------------------------------------------------
  dns: { family: 'edge', capacityRps: 100_000, latencyMs: 12, buffer: 5_000, fastHitRate: 0.8 },
  cdn: {
    family: 'cache',
    capacityRps: 200_000,
    latencyMs: 6,
    buffer: 5_000,
    terminalHitRate: 0.88,
  },
  aws_cloudfront: {
    family: 'cache',
    capacityRps: 250_000,
    latencyMs: 5,
    buffer: 5_000,
    terminalHitRate: 0.9,
  },
  firewall: { family: 'edge', capacityRps: 40_000, latencyMs: 4, buffer: 5_000, errorRate: 0.003 },
  reverse_proxy: { family: 'edge', capacityRps: 30_000, latencyMs: 5, buffer: 5_000 },
  aws_vpc: { family: 'edge', capacityRps: 500_000, latencyMs: 2, buffer: 5_000 },

  // --- Gateway ----------------------------------------------------------
  load_balancer: { family: 'gateway', capacityRps: 100_000, latencyMs: 3, buffer: 8_000 },
  api_gateway: { family: 'gateway', capacityRps: 8_000, latencyMs: 20, buffer: 6_000 },
  graphql_api: { family: 'gateway', capacityRps: 4_000, latencyMs: 45, buffer: 4_000 },
  service_mesh: { family: 'edge', capacityRps: 150_000, latencyMs: 4, buffer: 6_000 },
  websocket: { family: 'gateway', capacityRps: 10_000, latencyMs: 10, buffer: 5_000 },

  // --- Auth / config ----------------------------------------------------
  auth: { family: 'auth', capacityRps: 10_000, latencyMs: 25, buffer: 4_000, fastHitRate: 0.7 },
  secrets_vault: { family: 'auth', capacityRps: 8_000, latencyMs: 15, buffer: 3_000, fastHitRate: 0.85 },
  feature_flags: { family: 'auth', capacityRps: 50_000, latencyMs: 3, buffer: 4_000, fastHitRate: 0.95 },

  // --- Compute ----------------------------------------------------------
  service: { family: 'compute', capacityRps: 1_500, latencyMs: 45, buffer: 600 },
  aws_ec2: { family: 'compute', capacityRps: 2_000, latencyMs: 40, buffer: 700 },
  docker: { family: 'compute', capacityRps: 1_800, latencyMs: 45, buffer: 650 },
  kubernetes: {
    family: 'compute',
    capacityRps: 3_500,
    latencyMs: 40,
    buffer: 900,
    autoscale: { min: 1, max: 20 },
  },
  aws_lambda: {
    family: 'compute',
    capacityRps: 2_500,
    latencyMs: 90,
    buffer: 1_200,
    autoscale: { min: 1, max: 50 },
  },

  // --- Workers ----------------------------------------------------------
  worker: { family: 'worker', capacityRps: 300, latencyMs: 250, buffer: 1_500 },
  rpa_bot: { family: 'worker', capacityRps: 20, latencyMs: 3_000, buffer: 400 },

  // --- Schedulers -------------------------------------------------------
  cron: {
    family: 'scheduler',
    capacityRps: 1_000,
    latencyMs: 50,
    buffer: 500,
    schedule: { intervalMs: 15_000, batch: 40 },
  },
  n8n: {
    family: 'scheduler',
    capacityRps: 800,
    latencyMs: 400,
    buffer: 600,
    schedule: { intervalMs: 30_000, batch: 25 },
  },
  zapier_make: {
    family: 'scheduler',
    capacityRps: 600,
    latencyMs: 500,
    buffer: 600,
    schedule: { intervalMs: 45_000, batch: 20 },
  },
  temporal_workflow: {
    family: 'scheduler',
    capacityRps: 500,
    latencyMs: 800,
    buffer: 800,
    schedule: { intervalMs: 40_000, batch: 30 },
  },
  airflow_etl: {
    family: 'scheduler',
    capacityRps: 1_000,
    latencyMs: 500,
    buffer: 800,
    schedule: { intervalMs: 60_000, batch: 60 },
  },
  cicd: {
    family: 'scheduler',
    capacityRps: 100,
    latencyMs: 5_000,
    buffer: 300,
    schedule: { intervalMs: 60_000, batch: 1 },
  },
  terraform: {
    family: 'scheduler',
    capacityRps: 50,
    latencyMs: 8_000,
    buffer: 200,
    schedule: { intervalMs: 90_000, batch: 1 },
  },

  // --- Queues / streams -------------------------------------------------
  queue: { family: 'queue', capacityRps: 8_000, latencyMs: 5, buffer: 20_000, deepBuffer: true },
  aws_sqs_sns: { family: 'queue', capacityRps: 12_000, latencyMs: 4, buffer: 30_000, deepBuffer: true },
  event_stream: { family: 'queue', capacityRps: 25_000, latencyMs: 3, buffer: 50_000, deepBuffer: true },
  audit_log: { family: 'observability', capacityRps: 10_000, latencyMs: 6, buffer: 8_000, deepBuffer: true },

  // --- Cache ------------------------------------------------------------
  cache: { family: 'cache', capacityRps: 150_000, latencyMs: 3, buffer: 5_000, terminalHitRate: 0.85 },

  // --- Databases --------------------------------------------------------
  database: { family: 'database', capacityRps: 1_200, latencyMs: 25, buffer: 700 },
  postgres_sql: { family: 'database', capacityRps: 1_200, latencyMs: 22, buffer: 700 },
  aws_rds: { family: 'database', capacityRps: 1_400, latencyMs: 24, buffer: 750 },
  mongodb_nosql: { family: 'database', capacityRps: 3_000, latencyMs: 15, buffer: 900 },
  aws_dynamodb: { family: 'database', capacityRps: 10_000, latencyMs: 8, buffer: 1_500 },
  timeseries_db: { family: 'database', capacityRps: 3_000, latencyMs: 15, buffer: 900 },
  graph_db: { family: 'database', capacityRps: 600, latencyMs: 40, buffer: 500 },
  vector_db: { family: 'database', capacityRps: 800, latencyMs: 35, buffer: 600 },
  data_warehouse: { family: 'database', capacityRps: 300, latencyMs: 200, buffer: 400 },

  // --- Storage / search -------------------------------------------------
  object_storage: { family: 'storage', capacityRps: 20_000, latencyMs: 30, buffer: 4_000 },
  aws_s3: { family: 'storage', capacityRps: 25_000, latencyMs: 25, buffer: 4_000 },
  search: { family: 'search', capacityRps: 4_000, latencyMs: 30, buffer: 1_000 },

  // --- External ---------------------------------------------------------
  payment_gateway: {
    family: 'payment',
    capacityRps: 700,
    latencyMs: 350,
    buffer: 150,
    errorRate: 0.015,
  },
  notifications: {
    family: 'notification',
    capacityRps: 2_000,
    latencyMs: 90,
    buffer: 800,
    errorRate: 0.01,
  },

  // --- AI ---------------------------------------------------------------
  ai_agent: { family: 'ai', capacityRps: 40, latencyMs: 2_500, buffer: 60, errorRate: 0.02 },

  // --- Observability ----------------------------------------------------
  monitoring: { family: 'observability', capacityRps: 15_000, latencyMs: 8, buffer: 6_000 },
}

/** Families whose arrivals are a copy of traffic (observers), not a share of it. */
export function isObserver(type: ModuleType): boolean {
  return BEHAVIORS[type].family === 'observability'
}

/** Cache-like nodes where hits terminate the request instead of forwarding. */
export function isTerminalHit(type: ModuleType): boolean {
  return BEHAVIORS[type].terminalHitRate !== undefined
}
