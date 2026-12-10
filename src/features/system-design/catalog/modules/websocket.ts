import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const websocketDefinition: ModuleDefinition = {
  type: 'websocket',
  label: 'Live Chat Server (WebSocket)',
  role: 'Two-way live connection for chat & feeds',
  simpleAnalogy: 'Like an open phone call where both sides can speak immediately without dialing again each time.',
  purpose:
    'Keeps a live, persistent connection open with users so chat messages, stock prices, and typing indicators appear instantaneously.',
  howItWorks:
    'Upgrades an HTTP link into a persistent socket and uses Redis Pub/Sub behind the scenes to broadcast events across server instances.',
  whenToUse: [
    'Real-time chat rooms, live multiplayer games, and collaborative editors',
    'Instant notifications, live sports/stock tickers, and delivery maps',
  ],
  connectsWith: ['User App (Client)', 'Load Balancer', 'Fast Memory Cache'],
  scalingTip:
    'Pair multiple WebSocket servers with Redis Pub/Sub so a message sent to Server A reaches users connected to Server B.',
  examples: 'Socket.IO, Ably, Pusher, Liveblocks, AWS API Gateway WS',
  column: 2,
  category: 'core',
  accentClass: 'border-l-fuchsia-500',
  badgeClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  customization: {
    fields: getConfigFieldsForType('websocket'),
    schema: getConfigSchemaForModule('websocket'),
  },
}
