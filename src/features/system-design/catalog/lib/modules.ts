import type { DesignDetailLevel, GroupColorId, ModuleType } from '../../types.js'
import type { ModuleDefinition } from './moduleDefinition.js'
import { clientDefinition } from '../modules/client.js'
import { dnsDefinition } from '../modules/dns.js'
import { firewallDefinition } from '../modules/firewall.js'
import { reverse_proxyDefinition } from '../modules/reverse_proxy.js'
import { cdnDefinition } from '../modules/cdn.js'
import { load_balancerDefinition } from '../modules/load_balancer.js'
import { api_gatewayDefinition } from '../modules/api_gateway.js'
import { authDefinition } from '../modules/auth.js'
import { serviceDefinition } from '../modules/service.js'
import { graphql_apiDefinition } from '../modules/graphql_api.js'
import { websocketDefinition } from '../modules/websocket.js'
import { workerDefinition } from '../modules/worker.js'
import { cacheDefinition } from '../modules/cache.js'
import { queueDefinition } from '../modules/queue.js'
import { event_streamDefinition } from '../modules/event_stream.js'
import { payment_gatewayDefinition } from '../modules/payment_gateway.js'
import { searchDefinition } from '../modules/search.js'
import { notificationsDefinition } from '../modules/notifications.js'
import { databaseDefinition } from '../modules/database.js'
import { postgres_sqlDefinition } from '../modules/postgres_sql.js'
import { mongodb_nosqlDefinition } from '../modules/mongodb_nosql.js'
import { timeseries_dbDefinition } from '../modules/timeseries_db.js'
import { graph_dbDefinition } from '../modules/graph_db.js'
import { vector_dbDefinition } from '../modules/vector_db.js'
import { data_warehouseDefinition } from '../modules/data_warehouse.js'
import { object_storageDefinition } from '../modules/object_storage.js'
import { monitoringDefinition } from '../modules/monitoring.js'
import { aws_cloudfrontDefinition } from '../modules/aws_cloudfront.js'
import { aws_vpcDefinition } from '../modules/aws_vpc.js'
import { aws_lambdaDefinition } from '../modules/aws_lambda.js'
import { aws_ec2Definition } from '../modules/aws_ec2.js'
import { aws_sqs_snsDefinition } from '../modules/aws_sqs_sns.js'
import { aws_rdsDefinition } from '../modules/aws_rds.js'
import { aws_dynamodbDefinition } from '../modules/aws_dynamodb.js'
import { aws_s3Definition } from '../modules/aws_s3.js'
import { aws_api_gatewayDefinition } from '../modules/aws_api_gateway.js'
import { aws_albDefinition } from '../modules/aws_alb.js'
import { aws_ecsDefinition } from '../modules/aws_ecs.js'
import { aws_elasticacheDefinition } from '../modules/aws_elasticache.js'
import { aws_route53Definition } from '../modules/aws_route53.js'
import { aws_cognitoDefinition } from '../modules/aws_cognito.js'
import { aws_kinesisDefinition } from '../modules/aws_kinesis.js'
import { aws_eventbridgeDefinition } from '../modules/aws_eventbridge.js'
import { aws_step_functionsDefinition } from '../modules/aws_step_functions.js'
import { rate_limiterDefinition } from '../modules/rate_limiter.js'
import { cdc_connectorDefinition } from '../modules/cdc_connector.js'
import { distributed_lockDefinition } from '../modules/distributed_lock.js'
import { dlqDefinition } from '../modules/dlq.js'
import { etl_pipelineDefinition } from '../modules/etl_pipeline.js'
import { dockerDefinition } from '../modules/docker.js'
import { kubernetesDefinition } from '../modules/kubernetes.js'
import { cicdDefinition } from '../modules/cicd.js'
import { terraformDefinition } from '../modules/terraform.js'
import { secrets_vaultDefinition } from '../modules/secrets_vault.js'
import { service_meshDefinition } from '../modules/service_mesh.js'
import { feature_flagsDefinition } from '../modules/feature_flags.js'
import { audit_logDefinition } from '../modules/audit_log.js'
import { webhookDefinition } from '../modules/webhook.js'
import { n8nDefinition } from '../modules/n8n.js'
import { zapier_makeDefinition } from '../modules/zapier_make.js'
import { temporal_workflowDefinition } from '../modules/temporal_workflow.js'
import { airflow_etlDefinition } from '../modules/airflow_etl.js'
import { rpa_botDefinition } from '../modules/rpa_bot.js'
import { cronDefinition } from '../modules/cron.js'
import { ai_agentDefinition } from '../modules/ai_agent.js'
import { aws_eksDefinition } from '../modules/aws_eks.js'
import { aws_redshiftDefinition } from '../modules/aws_redshift.js'
import { aws_secrets_managerDefinition } from '../modules/aws_secrets_manager.js'
import { aws_wafDefinition } from '../modules/aws_waf.js'
import { aws_cloudwatchDefinition } from '../modules/aws_cloudwatch.js'
import { kafka_brokerDefinition } from '../modules/kafka_broker.js'
import { rabbitmq_brokerDefinition } from '../modules/rabbitmq_broker.js'
import { grpc_gatewayDefinition } from '../modules/grpc_gateway.js'
import { circuit_breakerDefinition } from '../modules/circuit_breaker.js'
import { cdn_edge_workerDefinition } from '../modules/cdn_edge_worker.js'
import { blob_cdn_originDefinition } from '../modules/blob_cdn_origin.js'
import { prometheus_grafanaDefinition } from '../modules/prometheus_grafana.js'
import { opentelemetry_collectorDefinition } from '../modules/opentelemetry_collector.js'
import { nginx_ingressDefinition } from '../modules/nginx_ingress.js'
import { llm_gatewayDefinition } from '../modules/llm_gateway.js'
import { rag_indexerDefinition } from '../modules/rag_indexer.js'

export { type ModuleCategory, type ModuleDefinition } from './moduleDefinition.js'

export const GROUP_COLOR_META: Record<
  GroupColorId,
  {
    label: string
    strokeHex: string
    fillRgba: string
    darkFillRgba: string
    threeHex: number
    pillClass: string
    swatchClass: string
  }
> = {
  indigo: {
    label: 'Indigo',
    strokeHex: '#4F46E5',
    fillRgba: 'rgba(99, 102, 241, 0.08)',
    darkFillRgba: 'rgba(99, 102, 241, 0.14)',
    threeHex: 0x6366f1,
    pillClass: 'border-indigo-500/60 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    swatchClass: 'bg-indigo-500',
  },
  emerald: {
    label: 'Emerald',
    strokeHex: '#059669',
    fillRgba: 'rgba(16, 185, 129, 0.08)',
    darkFillRgba: 'rgba(16, 185, 129, 0.14)',
    threeHex: 0x10b981,
    pillClass: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    swatchClass: 'bg-emerald-500',
  },
  sky: {
    label: 'Sky',
    strokeHex: '#0284C7',
    fillRgba: 'rgba(14, 165, 233, 0.08)',
    darkFillRgba: 'rgba(14, 165, 233, 0.14)',
    threeHex: 0x0ea5e9,
    pillClass: 'border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300',
    swatchClass: 'bg-sky-500',
  },
  amber: {
    label: 'Amber',
    strokeHex: '#D97706',
    fillRgba: 'rgba(245, 158, 11, 0.09)',
    darkFillRgba: 'rgba(245, 158, 11, 0.14)',
    threeHex: 0xf59e0b,
    pillClass: 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    swatchClass: 'bg-amber-500',
  },
  rose: {
    label: 'Rose',
    strokeHex: '#E11D48',
    fillRgba: 'rgba(244, 63, 94, 0.08)',
    darkFillRgba: 'rgba(244, 63, 94, 0.14)',
    threeHex: 0xf43f5e,
    pillClass: 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300',
    swatchClass: 'bg-rose-500',
  },
  slate: {
    label: 'Slate',
    strokeHex: '#475569',
    fillRgba: 'rgba(100, 116, 139, 0.08)',
    darkFillRgba: 'rgba(148, 163, 184, 0.12)',
    threeHex: 0x64748b,
    pillClass: 'border-slate-500/60 bg-slate-500/15 text-slate-700 dark:text-slate-300',
    swatchClass: 'bg-slate-500',
  },
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  clientDefinition,
  dnsDefinition,
  firewallDefinition,
  reverse_proxyDefinition,
  cdnDefinition,
  load_balancerDefinition,
  api_gatewayDefinition,
  authDefinition,
  serviceDefinition,
  graphql_apiDefinition,
  websocketDefinition,
  workerDefinition,
  cacheDefinition,
  queueDefinition,
  event_streamDefinition,
  payment_gatewayDefinition,
  searchDefinition,
  notificationsDefinition,
  databaseDefinition,
  postgres_sqlDefinition,
  mongodb_nosqlDefinition,
  timeseries_dbDefinition,
  graph_dbDefinition,
  vector_dbDefinition,
  data_warehouseDefinition,
  object_storageDefinition,
  monitoringDefinition,
  aws_cloudfrontDefinition,
  aws_vpcDefinition,
  aws_lambdaDefinition,
  aws_ec2Definition,
  aws_sqs_snsDefinition,
  aws_rdsDefinition,
  aws_dynamodbDefinition,
  aws_s3Definition,
  aws_api_gatewayDefinition,
  aws_albDefinition,
  aws_ecsDefinition,
  aws_elasticacheDefinition,
  aws_route53Definition,
  aws_cognitoDefinition,
  aws_kinesisDefinition,
  aws_eventbridgeDefinition,
  aws_step_functionsDefinition,
  rate_limiterDefinition,
  cdc_connectorDefinition,
  distributed_lockDefinition,
  dlqDefinition,
  etl_pipelineDefinition,
  dockerDefinition,
  kubernetesDefinition,
  cicdDefinition,
  terraformDefinition,
  secrets_vaultDefinition,
  service_meshDefinition,
  feature_flagsDefinition,
  audit_logDefinition,
  webhookDefinition,
  n8nDefinition,
  zapier_makeDefinition,
  temporal_workflowDefinition,
  airflow_etlDefinition,
  rpa_botDefinition,
  cronDefinition,
  ai_agentDefinition,
  aws_eksDefinition,
  aws_redshiftDefinition,
  aws_secrets_managerDefinition,
  aws_wafDefinition,
  aws_cloudwatchDefinition,
  kafka_brokerDefinition,
  rabbitmq_brokerDefinition,
  grpc_gatewayDefinition,
  circuit_breakerDefinition,
  cdn_edge_workerDefinition,
  blob_cdn_originDefinition,
  prometheus_grafanaDefinition,
  opentelemetry_collectorDefinition,
  nginx_ingressDefinition,
  llm_gatewayDefinition,
  rag_indexerDefinition,
]

export const MODULE_MAP: Record<ModuleType, ModuleDefinition> = Object.fromEntries(
  MODULE_DEFINITIONS.map((def) => [def.type, def]),
) as Record<ModuleType, ModuleDefinition>

export const DETAIL_LEVEL_META: Record<
  DesignDetailLevel,
  { label: string; badge: string; description: string }
> = {
  low: {
    label: 'Low Level',
    badge: 'MVP · 5–6 nodes',
    description: 'Simple, clean MVP with essential client, core services, and primary storage.',
  },
  mid: {
    label: 'Mid Level',
    badge: 'Balanced · 8–10 nodes',
    description: 'Adds load balancing, API gateway, caching, and async queues for reliability.',
  },
  high: {
    label: 'High Level',
    badge: 'Full Scale · 11–14 nodes',
    description: 'Full production architecture with CDN, search, replicas, storage, and monitoring.',
  },
}

const TYPE_ALIASES: Record<string, ModuleType> = {
  client: 'client',
  web: 'client',
  mobile: 'client',
  frontend: 'client',
  dns: 'dns',
  geodns: 'dns',
  cdn: 'cdn',
  firewall: 'firewall',
  waf: 'firewall',
  ddos: 'firewall',
  reverse_proxy: 'reverse_proxy',
  'reverse proxy': 'reverse_proxy',
  nginx: 'reverse_proxy',
  proxy: 'reverse_proxy',
  load_balancer: 'load_balancer',
  'load balancer': 'load_balancer',
  'load-balancer': 'load_balancer',
  loadbalancer: 'load_balancer',
  lb: 'load_balancer',
  api_gateway: 'api_gateway',
  'api gateway': 'api_gateway',
  'api-gateway': 'api_gateway',
  gateway: 'api_gateway',
  auth: 'auth',
  authentication: 'auth',
  service: 'service',
  server: 'service',
  api: 'service',
  backend: 'service',
  websocket: 'websocket',
  ws: 'websocket',
  wss: 'websocket',
  realtime: 'websocket',
  worker: 'worker',
  celery: 'worker',
  consumer: 'worker',
  cache: 'cache',
  redis: 'cache',
  queue: 'queue',
  'message queue': 'queue',
  event_stream: 'event_stream',
  'event stream': 'event_stream',
  kafka: 'kafka_broker',
  redpanda: 'event_stream',
  stream: 'event_stream',
  search: 'search',
  elasticsearch: 'search',
  opensearch: 'search',
  payment_gateway: 'payment_gateway',
  payment: 'payment_gateway',
  payments: 'payment_gateway',
  stripe: 'payment_gateway',
  razorpay: 'payment_gateway',
  notifications: 'notifications',
  notification: 'notifications',
  database: 'database',
  db: 'database',
  vector_db: 'vector_db',
  'vector db': 'vector_db',
  vector: 'vector_db',
  pinecone: 'vector_db',
  pgvector: 'vector_db',
  qdrant: 'vector_db',
  data_warehouse: 'data_warehouse',
  'data warehouse': 'data_warehouse',
  warehouse: 'data_warehouse',
  olap: 'data_warehouse',
  snowflake: 'data_warehouse',
  bigquery: 'data_warehouse',
  clickhouse: 'data_warehouse',
  object_storage: 'object_storage',
  'object storage': 'object_storage',
  'object-storage': 'object_storage',
  storage: 'object_storage',
  secrets_vault: 'secrets_vault',
  secrets: 'secrets_vault',
  vault: 'secrets_vault',
  kms: 'secrets_vault',
  monitoring: 'monitoring',
  observability: 'monitoring',
  metrics: 'monitoring',
  cloudwatch: 'aws_cloudwatch',

  // AWS aliases
  aws_lambda: 'aws_lambda',
  lambda: 'aws_lambda',
  serverless: 'aws_lambda',
  aws_ec2: 'aws_ec2',
  ec2: 'aws_ec2',
  vm: 'aws_ec2',
  aws_s3: 'aws_s3',
  s3: 'aws_s3',
  bucket: 'aws_s3',
  aws_rds: 'aws_rds',
  rds: 'aws_rds',
  aurora: 'aws_rds',
  aws_dynamodb: 'aws_dynamodb',
  dynamodb: 'aws_dynamodb',
  nosql: 'aws_dynamodb',
  aws_sqs_sns: 'aws_sqs_sns',
  sqs: 'aws_sqs_sns',
  sns: 'aws_sqs_sns',
  aws_api_gateway: 'aws_api_gateway',
  apigw: 'aws_api_gateway',
  aws_alb: 'aws_alb',
  alb: 'aws_alb',
  elb: 'aws_alb',
  aws_ecs: 'aws_ecs',
  ecs: 'aws_ecs',
  fargate: 'aws_ecs',
  aws_elasticache: 'aws_elasticache',
  elasticache: 'aws_elasticache',
  aws_route53: 'aws_route53',
  route53: 'aws_route53',
  aws_cognito: 'aws_cognito',
  cognito: 'aws_cognito',
  iam: 'aws_cognito',
  aws_kinesis: 'aws_kinesis',
  kinesis: 'aws_kinesis',
  firehose: 'aws_kinesis',
  aws_eventbridge: 'aws_eventbridge',
  eventbridge: 'aws_eventbridge',
  aws_step_functions: 'aws_step_functions',
  step_functions: 'aws_step_functions',
  sfn: 'aws_step_functions',
  aws_cloudfront: 'aws_cloudfront',
  cloudfront: 'aws_cloudfront',
  aws_vpc: 'aws_vpc',
  vpc: 'aws_vpc',
  aws_eks: 'aws_eks',
  aws_redshift: 'aws_redshift',
  redshift: 'aws_redshift',
  aws_secrets_manager: 'aws_secrets_manager',
  secrets_manager: 'aws_secrets_manager',
  aws_waf: 'aws_waf',
  aws_cloudwatch: 'aws_cloudwatch',
  xray: 'aws_cloudwatch',
  kafka_broker: 'kafka_broker',
  rabbitmq_broker: 'rabbitmq_broker',
  rabbitmq: 'rabbitmq_broker',
  amqp: 'rabbitmq_broker',
  grpc_gateway: 'grpc_gateway',
  grpc: 'grpc_gateway',
  protobuf: 'grpc_gateway',
  circuit_breaker: 'circuit_breaker',
  resilience4j: 'circuit_breaker',
  cdn_edge_worker: 'cdn_edge_worker',
  edge_worker: 'cdn_edge_worker',
  workers: 'cdn_edge_worker',
  blob_cdn_origin: 'blob_cdn_origin',
  ffmpeg: 'blob_cdn_origin',
  transcoder: 'blob_cdn_origin',
  prometheus_grafana: 'prometheus_grafana',
  prometheus: 'prometheus_grafana',
  grafana: 'prometheus_grafana',
  opentelemetry_collector: 'opentelemetry_collector',
  otel: 'opentelemetry_collector',
  jaeger: 'opentelemetry_collector',
  nginx_ingress: 'nginx_ingress',
  ingress: 'nginx_ingress',
  traefik: 'nginx_ingress',
  llm_gateway: 'llm_gateway',
  ai_gateway: 'llm_gateway',
  openrouter: 'llm_gateway',
  litellm: 'llm_gateway',
  rag_indexer: 'rag_indexer',
  rag: 'rag_indexer',
  embeddings: 'rag_indexer',
  rate_limiter: 'rate_limiter',
  ratelimiter: 'rate_limiter',
  throttler: 'rate_limiter',
  cdc_connector: 'cdc_connector',
  cdc: 'cdc_connector',
  debezium: 'cdc_connector',
  distributed_lock: 'distributed_lock',
  etcd: 'distributed_lock',
  zookeeper: 'distributed_lock',
  redlock: 'distributed_lock',
  dlq: 'dlq',
  dead_letter_queue: 'dlq',
  etl_pipeline: 'etl_pipeline',
  flink: 'etl_pipeline',
  spark: 'etl_pipeline',
  glue: 'etl_pipeline',

  // Containers & DevOps
  docker: 'docker',
  container: 'docker',
  kubernetes: 'kubernetes',
  k8s: 'kubernetes',
  eks: 'aws_eks',
  terraform: 'terraform',
  iac: 'terraform',
  cicd: 'cicd',
  'ci/cd': 'cicd',
  pipeline: 'cicd',
  github_actions: 'cicd',

  // Automation & AI
  n8n: 'n8n',
  workflow: 'n8n',
  zapier_make: 'zapier_make',
  zapier: 'zapier_make',
  make: 'zapier_make',
  pipedream: 'zapier_make',
  temporal_workflow: 'temporal_workflow',
  temporal: 'temporal_workflow',
  inngest: 'temporal_workflow',
  saga: 'temporal_workflow',
  airflow_etl: 'airflow_etl',
  airflow: 'airflow_etl',
  etl: 'airflow_etl',
  elt: 'airflow_etl',
  dagster: 'airflow_etl',
  prefect: 'airflow_etl',
  dbt: 'airflow_etl',
  rpa_bot: 'rpa_bot',
  rpa: 'rpa_bot',
  playwright: 'rpa_bot',
  puppeteer: 'rpa_bot',
  scraper: 'rpa_bot',
  webhook: 'webhook',
  trigger: 'webhook',
  cron: 'cron',
  scheduler: 'cron',
  ai_agent: 'ai_agent',
  ai: 'ai_agent',
  llm: 'ai_agent',
  agent: 'ai_agent',
  graphql_api: 'graphql_api',
  graphql: 'graphql_api',
  apollo: 'graphql_api',
  hasura: 'graphql_api',
  bff: 'graphql_api',
  postgres_sql: 'postgres_sql',
  postgres: 'postgres_sql',
  postgresql: 'postgres_sql',
  mysql: 'postgres_sql',
  sql: 'postgres_sql',
  mongodb_nosql: 'mongodb_nosql',
  mongodb: 'mongodb_nosql',
  mongo: 'mongodb_nosql',
  firestore: 'mongodb_nosql',
  timeseries_db: 'timeseries_db',
  timescaledb: 'timeseries_db',
  influxdb: 'timeseries_db',
  timeseries: 'timeseries_db',
  graph_db: 'graph_db',
  neo4j: 'graph_db',
  neptune: 'graph_db',
  graph: 'graph_db',
  service_mesh: 'service_mesh',
  istio: 'service_mesh',
  linkerd: 'service_mesh',
  mesh: 'service_mesh',
  feature_flags: 'feature_flags',
  launchdarkly: 'feature_flags',
  flags: 'feature_flags',
  audit_log: 'audit_log',
  siem: 'audit_log',
  cloudtrail: 'audit_log',
  audit: 'audit_log',
}

export function normalizeModuleType(raw: string | undefined): ModuleType {
  if (!raw) return 'service'
  const key = raw.trim().toLowerCase()
  return TYPE_ALIASES[key] ?? 'service'
}
