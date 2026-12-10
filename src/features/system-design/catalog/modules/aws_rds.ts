import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_rdsDefinition: ModuleDefinition = {
  type: 'aws_rds',
  label: 'AWS SQL Database (RDS)',
  role: 'Managed SQL database with auto backups',
  simpleAnalogy: 'Like hiring a professional pit crew to back up, patch, and keep your SQL database running smoothly.',
  purpose:
    'Managed PostgreSQL, MySQL, or Aurora on AWS featuring automated daily snapshots, easy read replicas, and Multi-AZ automatic failover.',
  howItWorks:
    'Handles OS patching and keeps a warm standby copy in another building (AZ); if the main database fails, it switches over in ~60 seconds.',
  whenToUse: [
    'Production user, payment, booking, and inventory tables on AWS',
    'Teams wanting reliable PostgreSQL/MySQL without manual DBA chores',
  ],
  connectsWith: ['Server', 'Cloud Server (AWS EC2)', 'Fast Memory Cache'],
  scalingTip:
    'Enable Multi-AZ for production reliability and put RDS Proxy in front if Serverless Functions (Lambda) connect to it.',
  examples: 'Amazon RDS PostgreSQL, Amazon Aurora, RDS Proxy',
  column: 4,
  category: 'aws',
  accentClass: 'border-l-blue-600',
  badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  customization: {
    fields: getConfigFieldsForType('aws_rds'),
    schema: getConfigSchemaForModule('aws_rds'),
  },
}
