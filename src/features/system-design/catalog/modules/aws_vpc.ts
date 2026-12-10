import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_vpcDefinition: ModuleDefinition = {
  type: 'aws_vpc',
  label: 'Private Network (AWS VPC)',
  role: 'Keeps servers & databases hidden safely from public',
  simpleAnalogy: 'Like a fenced private office park with only one guarded front gate and locked back rooms for valuables.',
  purpose:
    'Your own isolated virtual network inside AWS separating public load balancers from private backend servers and locked-down databases.',
  howItWorks:
    'Splits your cloud into Public Subnets (Load Balancers) and Private Subnets (Servers & Databases) governed by Security Group firewall rules.',
  whenToUse: [
    'Ensuring hackers on the public internet can never directly ping your RDS Database',
    'Organizing production staging and enterprise compliance networks',
  ],
  connectsWith: ['Load Balancer', 'Cloud Server (AWS EC2)', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Put Databases in isolated private subnets with zero public IP addresses—only your backend Servers should be allowed to connect.',
  examples: 'AWS VPC, Public/Private Subnets, NAT Gateway, Security Groups',
  column: 1,
  category: 'aws',
  accentClass: 'border-l-emerald-600',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('aws_vpc'),
    schema: getConfigSchemaForModule('aws_vpc'),
  },
}
