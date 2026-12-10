import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const kubernetesDefinition: ModuleDefinition = {
  type: 'kubernetes',
  label: 'Container Manager (Kubernetes)',
  role: 'Auto-starts, scales & heals app containers',
  simpleAnalogy: 'Like a ship’s harbor master automatically loading, replacing, and balancing hundreds of shipping containers across docks.',
  purpose:
    'Orchestrates many Docker containers across a fleet of machines—automatically restarting crashed apps and rolling out zero-downtime updates.',
  howItWorks:
    'Watches your desired state (“keep 4 Servers running”), checks health probes, and auto-scales pods up/down based on CPU or traffic.',
  whenToUse: [
    'Teams running multiple microservices needing auto-healing and rolling updates',
    'Portably running workloads across AWS EKS, Google GKE, or private servers',
  ],
  connectsWith: ['App Box (Docker Container)', 'Load Balancer', 'Internal Traffic Guard (Mesh)'],
  scalingTip:
    'If your team is small (1–3 apps), consider simpler ECS/Cloud Run first; adopt Kubernetes when multi-service scaling warrants it.',
  examples: 'Kubernetes (K8s), Amazon EKS, Google GKE, Helm',
  column: 2,
  category: 'devops',
  accentClass: 'border-l-blue-600',
  badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  customization: {
    fields: getConfigFieldsForType('kubernetes'),
    schema: getConfigSchemaForModule('kubernetes'),
  },
}
