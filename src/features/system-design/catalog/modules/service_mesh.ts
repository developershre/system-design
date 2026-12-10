import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const service_meshDefinition: ModuleDefinition = {
  type: 'service_mesh',
  label: 'Internal Traffic Guard (Mesh)',
  role: 'Encrypts & retries private calls between servers',
  simpleAnalogy: 'Like diplomatic couriers carrying locked briefcases between internal government offices automatically.',
  purpose:
    'Adds tiny sidecar helpers beside Kubernetes containers to enforce mutual TLS encryption, smart retries, and traffic splitting automatically.',
  howItWorks:
    'Intercepts server-to-server calls inside the cluster to add zero-trust encryption and canary routing (send 5% to v2) without app code changes.',
  whenToUse: [
    'Strict zero-trust mTLS encryption between many internal microservices',
    'Canary testing (5% -> 50% -> 100%) and automatic circuit breaking',
  ],
  connectsWith: ['Container Manager (Kubernetes)', 'Server', 'Health & Logs Monitor'],
  scalingTip:
    'Only add a Service Mesh once you have 10+ microservices needing mTLS or fine-grained canary traffic control.',
  examples: 'Istio, Linkerd, Cilium, AWS App Mesh',
  column: 2,
  category: 'devops',
  accentClass: 'border-l-cyan-600',
  badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  customization: {
    fields: getConfigFieldsForType('service_mesh'),
    schema: getConfigSchemaForModule('service_mesh'),
  },
}
