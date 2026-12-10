import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const opentelemetry_collectorDefinition: ModuleDefinition = {
  type: 'opentelemetry_collector',
  label: 'Tracing (OpenTelemetry)',
  role: 'Distributed trace spans & telemetry pipeline',
  simpleAnalogy: 'Like putting a GPS tracker on a single request so you see the exact millisecond spent inside every microservice.',
  purpose:
    'Receives OTLP traces, metrics, and logs from every tier, applies tail-sampling & PII scrubbing, and exports cleanly to tracing UIs.',
  howItWorks:
    'Services propagate W3C traceparent headers across HTTP, gRPC, and Kafka; spans assemble into end-to-end flamegraphs.',
  whenToUse: [
    'Pinpointing which microservice, cache miss, or SQL query caused a p99 latency spike',
    'Standardizing observability vendor-agnostically across Node, Go, Python, and Java',
  ],
  connectsWith: ['API Gateway', 'Backend Server (Service)', 'Prometheus & Grafana'],
  scalingTip:
    'Use head-sampling (1–5%) at high RPS plus tail-sampling at the Collector to capture 100% of slow (>500ms) and errored traces.',
  examples: 'OpenTelemetry Collector, Jaeger, Grafana Tempo, Honeycomb',
  column: 5,
  category: 'devops',
  accentClass: 'border-l-sky-500',
  badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  customization: {
    fields: getConfigFieldsForType('opentelemetry_collector'),
    schema: getConfigSchemaForModule('opentelemetry_collector'),
  },
}
