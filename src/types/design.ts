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
  | 'aws_s3'
  | 'aws_rds'
  | 'aws_dynamodb'
  | 'aws_sqs_sns'
  | 'aws_cloudfront'
  | 'aws_vpc'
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

export interface DesignGroup {
  id: string
  name: string
  color: GroupColorId
  nodeIds: string[]
}

export interface DesignNode {
  id: string
  type: ModuleType
  name: string
  desc: string
  x: number
  y: number
}

export interface DesignEdge {
  id: string
  from: string
  to: string
  label: string
  waypoint?: { x: number; y: number }
  routeBend?: 'auto' | 'flip'
}

export interface GeneratedComponent {
  id: string
  name: string
  type: string
  desc?: string
}

export interface GeneratedLink {
  from: string
  to: string
  label?: string
}

export interface GenerationResponse {
  summary: string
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
