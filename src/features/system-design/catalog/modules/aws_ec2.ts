import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_ec2Definition: ModuleDefinition = {
  type: 'aws_ec2',
  label: 'Cloud Server (AWS EC2)',
  role: 'Virtual computer running your backend 24/7',
  simpleAnalogy: 'Like renting a dedicated computer inside Amazon’s data center that stays on non-stop.',
  purpose:
    'Full virtual servers on AWS for steady 24/7 APIs, WebSockets, machine learning models, or custom software needing OS control.',
  howItWorks:
    'Runs inside an Auto Scaling Group behind a Load Balancer so AWS automatically launches extra EC2 computers when CPU gets busy.',
  whenToUse: [
    'Always-on backends with predictable traffic (cheaper than serverless at high scale)',
    'Long-running WebSockets, GPU AI inference, or custom Linux binaries',
  ],
  connectsWith: ['Load Balancer', 'Private Network (AWS VPC)', 'AWS SQL Database (RDS)'],
  scalingTip:
    'Spread your EC2 Auto Scaling Group across at least 2 Availability Zones so a single data center issue won’t take you offline.',
  examples: 'AWS EC2, Auto Scaling Groups, Spot Instances',
  column: 2,
  category: 'aws',
  accentClass: 'border-l-amber-600',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('aws_ec2'),
    schema: getConfigSchemaForModule('aws_ec2'),
  },
}
