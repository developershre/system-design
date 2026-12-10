import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const payment_gatewayDefinition: ModuleDefinition = {
  type: 'payment_gateway',
  label: 'Payment Processor',
  role: 'Safely handles cards, UPI, checkout & refunds',
  simpleAnalogy: 'Like a bank-approved card terminal at a store so the shop never has to guard raw credit card numbers itself.',
  purpose:
    'Collects cards, UPI, and wallets securely under PCI compliance, runs fraud checks, and tells your Server when payment succeeds.',
  howItWorks:
    'The User App sends card details directly to Stripe/Razorpay; they return a safe token and send a signed Webhook when funds settle.',
  whenToUse: [
    'E-commerce checkouts, SaaS subscriptions, marketplace payouts, and refunds',
    'Accepting global cards, Apple Pay, Google Pay, or UPI securely',
  ],
  connectsWith: ['User App (Client)', 'Server', 'Instant Trigger (Webhook)'],
  scalingTip:
    'Always use idempotency keys on charge requests and verify payment status via signed Webhooks—never trust client browser redirects alone.',
  examples: 'Stripe, Razorpay, PayPal, Adyen',
  column: 3,
  category: 'core',
  accentClass: 'border-l-emerald-600',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('payment_gateway'),
    schema: getConfigSchemaForModule('payment_gateway'),
  },
}
