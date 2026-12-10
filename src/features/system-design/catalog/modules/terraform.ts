import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const terraformDefinition: ModuleDefinition = {
  type: 'terraform',
  label: 'Cloud Setup Code (Terraform)',
  role: 'Builds servers & DBs from a saved blueprint',
  simpleAnalogy: 'Like an architect’s master blueprint so builders construct the exact same house cleanly in every neighborhood.',
  purpose:
    'Infrastructure-as-Code tool that creates VPCs, databases, buckets, and load balancers from versioned config files instead of manual clicks.',
  howItWorks:
    'Reads your `.tf` blueprint, previews exact changes (`terraform plan`), and safely creates or updates cloud resources across dev/prod.',
  whenToUse: [
    'Spinning up identical staging and production environments with one command',
    'Tracking every cloud firewall or database change inside Git pull requests',
  ],
  connectsWith: ['Private Network (AWS VPC)', 'AWS SQL Database (RDS)', 'Auto Build & Deploy (CI/CD)'],
  scalingTip:
    'Store Terraform state remotely (e.g., S3 + locking) so teammates never accidentally overwrite each other’s cloud changes.',
  examples: 'Terraform, OpenTofu, Pulumi, AWS CDK',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-violet-600',
  badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  customization: {
    fields: getConfigFieldsForType('terraform'),
    schema: getConfigSchemaForModule('terraform'),
  },
}
