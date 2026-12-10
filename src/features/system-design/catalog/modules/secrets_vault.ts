import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const secrets_vaultDefinition: ModuleDefinition = {
  type: 'secrets_vault',
  label: 'Password & Key Safe (Vault)',
  role: 'Locks away API keys, passwords & certs',
  simpleAnalogy: 'Like a bank safety-deposit box that hands workers a temporary badge instead of writing the vault code on sticky notes.',
  purpose:
    'Encrypted vault storing database passwords, Stripe API keys, and SSL keys safely outside Git code, with automatic rotation.',
  howItWorks:
    'Servers prove their identity via IAM/Kubernetes roles at startup and fetch short-lived decrypted secrets straight into memory.',
  whenToUse: [
    'Keeping DB passwords, JWT secrets, and third-party API keys out of Git',
    'Automatically rotating keys every 30 days for SOC2/security compliance',
  ],
  connectsWith: ['Server', 'Container Manager (Kubernetes)', 'Security Activity Log (Audit)'],
  scalingTip:
    'Never commit `.env` secrets to GitHub—fetch secrets at deploy/runtime from Secrets Manager or HashiCorp Vault.',
  examples: 'AWS Secrets Manager, HashiCorp Vault, Doppler, KMS',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-amber-600',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('secrets_vault'),
    schema: getConfigSchemaForModule('secrets_vault'),
  },
}
