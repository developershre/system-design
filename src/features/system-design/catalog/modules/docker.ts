import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const dockerDefinition: ModuleDefinition = {
  type: 'docker',
  label: 'App Box (Docker Container)',
  role: 'Packs app + tools so it runs the same anywhere',
  simpleAnalogy: 'Like a sealed shipping container that carries everything inside cleanly from laptop to any cloud server.',
  purpose:
    'Packages your code, libraries, and runtime into one portable container image so “it works on my laptop” works identically in production.',
  howItWorks:
    'Builds lightweight layered images from a Dockerfile and runs them isolated inside ECS, Kubernetes, or Cloud Run.',
  whenToUse: [
    'Ending environment mismatch bugs between developer laptops and production',
    'Running Node, Python, Go, and workers side-by-side cleanly',
  ],
  connectsWith: ['Container Manager (Kubernetes)', 'Auto Build & Deploy (CI/CD)', 'Load Balancer'],
  scalingTip:
    'Use multi-stage Dockerfiles and slim base images (like Alpine/Distroless) so containers start in seconds and stay secure.',
  examples: 'Docker, Amazon ECS, Google Cloud Run, Fly.io',
  column: 2,
  category: 'devops',
  accentClass: 'border-l-sky-600',
  badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  customization: {
    fields: getConfigFieldsForType('docker'),
    schema: getConfigSchemaForModule('docker'),
  },
}
