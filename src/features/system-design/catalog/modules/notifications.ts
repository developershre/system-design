import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const notificationsDefinition: ModuleDefinition = {
  type: 'notifications',
  label: 'Alerts (Email / Push / SMS)',
  role: 'Sends OTPs, push alerts, emails & texts',
  simpleAnalogy: 'Like a courier desk that decides whether to send a letter by email, SMS text, or phone alert.',
  purpose:
    'Delivers verification OTP codes, receipts, shipping alerts, and mobile push notifications through specialized providers.',
  howItWorks:
    'Reads jobs from a Task Queue, checks user Do-Not-Disturb preferences, renders HTML/text templates, and dispatches via FCM, APNs, Twilio, or Resend.',
  whenToUse: [
    'Login OTP codes, order receipts, password resets, and chat push alerts',
    'Keeping slow email/SMS API calls out of your main Server request cycle',
  ],
  connectsWith: ['Task Queue', 'Background Job Worker', 'User App (Client)'],
  scalingTip:
    'Put urgent OTP codes in a separate high-priority queue from bulk marketing newsletters so promos never delay login codes.',
  examples: 'Firebase FCM, Apple APNs, Twilio, SendGrid, Resend',
  column: 3,
  category: 'core',
  accentClass: 'border-l-rose-500',
  badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  customization: {
    fields: getConfigFieldsForType('notifications'),
    schema: getConfigSchemaForModule('notifications'),
  },
}
