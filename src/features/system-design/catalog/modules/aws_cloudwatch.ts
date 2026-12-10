import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const aws_cloudwatchDefinition: ModuleDefinition = {
  type: 'aws_cloudwatch',
  label: 'AWS CloudWatch / X-Ray',
  role: 'Central AWS metrics, alarms, logs & trace maps',
  simpleAnalogy: 'Like an AWS flight cockpit combining live engine gauges, error alerts, and request trace timelines.',
  purpose:
    'Collects Lambda, ECS, ALB, and RDS metrics, centralizes structured logs, and visualizes distributed X-Ray latency traces.',
  howItWorks:
    'Streams telemetry from AWS services into CloudWatch Logs & Metrics, triggering SNS/PagerDuty alarms or Auto Scaling policies.',
  whenToUse: [
    'Tracking p95/p99 latency, 5xx spikes, and SQS queue age across AWS workloads',
    'Tracing slow downstream hops with X-Ray service maps',
  ],
  connectsWith: ['AWS ECS / Fargate', 'Serverless Function (Lambda)', 'AWS Message Queue (SQS/SNS)'],
  scalingTip:
    'Use CloudWatch Embedded Metric Format (EMF) in JSON logs instead of synchronous PutMetricData calls to avoid latency overhead.',
  examples: 'Amazon CloudWatch, AWS X-Ray, CloudWatch Synthetics',
  column: 5,
  category: 'aws',
  accentClass: 'border-l-rose-600',
  badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  customization: {
    fields: getConfigFieldsForType('aws_cloudwatch'),
    schema: getConfigSchemaForModule('aws_cloudwatch'),
  },
}
