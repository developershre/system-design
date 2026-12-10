import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const authDefinition: ModuleDefinition = {
  type: 'auth',
  label: 'Login & Auth',
  role: 'Sign-in, passwords, tokens & permissions',
  simpleAnalogy: 'Like a hotel keycard desk that checks your ID once and hands you a card that opens your room.',
  purpose:
    'Verifies who the user is (email/password, Google/Apple login, 2FA) and issues secure access tokens for the rest of your app.',
  howItWorks:
    'Hashes passwords safely, validates OAuth logins, and returns signed JWT tokens or sessions that Servers check in microseconds.',
  whenToUse: [
    'User sign-up, login, Google/GitHub SSO, and password resets',
    'Controlling Admin vs. Customer permissions across all endpoints',
  ],
  connectsWith: ['API Gateway', 'Server', 'Main Database'],
  scalingTip:
    'Keep auth checks fast using signed stateless JWTs or caching active sessions in Redis instead of querying SQL on every click.',
  examples: 'Auth0, Clerk, Supabase Auth, Keycloak, AWS Cognito',
  column: 2,
  category: 'core',
  accentClass: 'border-l-amber-500',
  badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  customization: {
    fields: getConfigFieldsForType('auth'),
    schema: getConfigSchemaForModule('auth'),
  },
}
