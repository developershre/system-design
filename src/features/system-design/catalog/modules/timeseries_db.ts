import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const timeseries_dbDefinition: ModuleDefinition = {
  type: 'timeseries_db',
  label: 'Time & Metrics DB',
  role: 'Stores fast time-stamped logs & IoT data',
  simpleAnalogy: 'Like an automatic fitness tracker recording your heart rate every second and shrinking old months cleanly.',
  purpose:
    'Built specifically for millions of timestamped readings (IoT sensors, CPU metrics, stock ticks) with fast chart rollups and auto-compression.',
  howItWorks:
    'Groups incoming writes into time chunks (hours/days), compresses older data heavily, and pre-computes hourly/daily averages.',
  whenToUse: [
    'IoT smart-home/fleet sensors, server monitoring metrics, and financial charts',
    'Append-heavy telemetry where querying “last 24 hours by 5-min bucket” must be instant',
  ],
  connectsWith: ['Live Event Stream', 'Server', 'Health & Logs Monitor'],
  scalingTip:
    'Set retention policies to automatically downsample old 1-second data into 1-hour summaries after 30 days to save storage.',
  examples: 'TimescaleDB, InfluxDB, QuestDB, Prometheus',
  column: 4,
  category: 'core',
  accentClass: 'border-l-teal-600',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('timeseries_db'),
    schema: getConfigSchemaForModule('timeseries_db'),
  },
}
