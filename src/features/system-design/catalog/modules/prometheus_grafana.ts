import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const prometheus_grafanaDefinition: ModuleDefinition = {
  type: 'prometheus_grafana',
  label: 'Prometheus & Grafana',
  role: 'Time-series metrics scraping & live SLO dashboards',
  simpleAnalogy: 'Like an ICU heart monitor plotting RPS, memory pressure, error rates, and p99 graphs in real time.',
  purpose:
    'Scrapes /metrics endpoints from services, caches, and Kubernetes nodes, evaluating PromQL alerts and rendering Grafana dashboards.',
  howItWorks:
    'Pulls numeric counters/histograms on 15s intervals, stores compressed TSDB blocks, and dispatches alerts via Alertmanager.',
  whenToUse: [
    'Monitoring RED metrics (Rate, Errors, Duration) and saturation across microservices',
    'Tracking SLA/SLO error budgets and triggering autoscaling/pager alerts',
  ],
  connectsWith: ['Container Manager (Kubernetes)', 'Backend Server (Service)', 'PostgreSQL (SQL DB)'],
  scalingTip:
    'Never put high-cardinality unbounded IDs (like userId or requestId) inside Prometheus metric labels or TSDB RAM explodes.',
  examples: 'Prometheus, Grafana, VictoriaMetrics, Datadog',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-orange-500',
  badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  customization: {
    fields: getConfigFieldsForType('prometheus_grafana'),
    schema: getConfigSchemaForModule('prometheus_grafana'),
  },
}
