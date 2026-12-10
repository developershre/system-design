import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const distributed_lockDefinition: ModuleDefinition = {
  type: 'distributed_lock',
  label: 'Lock / Coordinator (etcd)',
  role: 'Distributed locks, leases & leader election',
  simpleAnalogy: 'Like a shared relay baton guaranteeing only one server edits a critical seat or cron job at once.',
  purpose:
    'Provides strongly consistent consensus, TTL leases, configuration watches, and distributed mutual exclusion across clusters.',
  howItWorks:
    'Uses Raft/Paxos consensus (etcd, ZooKeeper) or fenced Redis Redlock leases so split-brain workers never double-process tasks.',
  whenToUse: [
    'Preventing double-booking of inventory, double-billing, or duplicate cron runs across nodes',
    'Electing a single active cluster leader cleanly during node failovers',
  ],
  connectsWith: ['Backend Server (Service)', 'Background Worker', 'PostgreSQL (SQL DB)'],
  scalingTip:
    'Always attach monotonically increasing fencing tokens from the lock service to downstream DB writes to stop stale GC-paused holders.',
  examples: 'etcd, Apache ZooKeeper, Consul, Redis Redlock',
  column: 3,
  category: 'core',
  accentClass: 'border-l-stone-600',
  badgeClass: 'bg-stone-500/10 text-stone-700 dark:text-stone-300',
  customization: {
    fields: getConfigFieldsForType('distributed_lock'),
    schema: getConfigSchemaForModule('distributed_lock'),
  },
}
