import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const nginx_ingressDefinition: ModuleDefinition = {
  type: 'nginx_ingress',
  label: 'Ingress Controller (NGINX)',
  role: 'Kubernetes cluster edge router & TLS cert manager',
  simpleAnalogy: 'Like the main reception gate outside a Kubernetes harbor routing domain paths safely to internal services.',
  purpose:
    'Watches Kubernetes Ingress/Gateway API rules to terminate TLS (cert-manager) and route external traffic onto cluster pods.',
  howItWorks:
    'Continuously reloads Envoy/NGINX upstream tables as pods scale up or down, handling sticky sessions, WebSockets, and canary splits.',
  whenToUse: [
    'Routing multiple domains and paths cleanly into a Kubernetes or EKS cluster',
    'Managing automatic Let’s Encrypt TLS certificates and HTTP->HTTPS redirects',
  ],
  connectsWith: ['Load Balancer', 'Container Manager (Kubernetes)', 'Internal Traffic Guard (Mesh)'],
  scalingTip:
    'Pair Ingress with PodDisruptionBudgets and graceful preStop hooks so zero in-flight requests drop during pod rollouts.',
  examples: 'NGINX Ingress, Traefik, Envoy Gateway, Kong Ingress',
  column: 1,
  category: 'devops',
  accentClass: 'border-l-emerald-600',
  badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  customization: {
    fields: getConfigFieldsForType('nginx_ingress'),
    schema: getConfigSchemaForModule('nginx_ingress'),
  },
}
