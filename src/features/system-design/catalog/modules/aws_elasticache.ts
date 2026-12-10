import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_elasticacheDefinition: ModuleDefinition = {
  type: 'aws_elasticache',
  label: 'AWS ElastiCache (Redis)',
  role: 'Managed in-memory Redis/Valkey cache cluster',
  simpleAnalogy: 'Like a high-speed RAM vault right next to your AWS compute so hot reads return in under a millisecond.',
  purpose:
    'Fully managed sub-millisecond Redis and Valkey clusters for caching queries, rate limiting, leaderboards, and user sessions.',
  howItWorks:
    'Keeps hot key-value data shards in memory across Availability Zones with automatic failover and Multi-AZ read replicas.',
  whenToUse: [
    'Protecting AWS RDS from read spikes and repetitive joins',
    'Distributed session stores, pub/sub fan-out, and sliding-window rate counters',
  ],
  connectsWith: ['AWS ECS / Fargate', 'Serverless Function (Lambda)', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Enable Cluster Mode with multiple shards and set maxmemory-policy to allkeys-lru or volatile-lfu to prevent eviction storms.',
  examples: 'Amazon ElastiCache for Redis / Valkey, MemoryDB',
  column: 3,
  category: 'aws',
  accentClass: 'border-l-rose-500',
  badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  customization: {
    fields: getConfigFieldsForType('aws_elasticache'),
    schema: getConfigSchemaForModule('aws_elasticache'),
  },
}
