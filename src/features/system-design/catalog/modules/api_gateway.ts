import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const api_gatewayDefinition: ModuleDefinition = {
  type: 'api_gateway',
  label: 'API Gateway',
  role: 'Front door that routes calls & limits abuse',
  simpleAnalogy: 'Like an airport check-in counter that verifies your ticket and sends you to the right gate.',
  purpose:
    'Single public entry point that checks login tokens, stops users from spamming requests (rate limiting), and routes URLs like /orders or /users to the right server.',
  howItWorks:
    'Receives every API call, verifies JWTs/API keys, enforces per-user quotas, and forwards clean requests to internal Servers.',
  whenToUse: [
    'You have multiple backend Servers (Auth, Orders, Search) behind one domain',
    'Enforcing rate limits, CORS, API keys, and request logging centrally',
  ],
  connectsWith: ['User App (Client)', 'Login & Auth', 'Server'],
  scalingTip:
    'Enable strict rate limits per IP or user ID at the API Gateway so one noisy user cannot slow down everyone else.',
  examples: 'Kong, AWS API Gateway, KrakenD, Traefik',
  column: 1,
  category: 'core',
  accentClass: 'border-l-indigo-500',
  badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  customization: {
    fields: getConfigFieldsForType('api_gateway'),
    schema: getConfigSchemaForModule('api_gateway'),
  },
}
