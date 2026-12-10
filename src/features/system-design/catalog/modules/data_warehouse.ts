import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const data_warehouseDefinition: ModuleDefinition = {
  type: 'data_warehouse',
  label: 'Analytics Warehouse',
  role: 'Crunches huge history data for charts & BI',
  simpleAnalogy: 'Like a giant accounting vault where millions of past receipts are totaled up for monthly business reports.',
  purpose:
    'Column-based analytics database built to scan billions of historical rows for dashboards, revenue funnels, and ML training.',
  howItWorks:
    'Data pipelines copy nightly or streaming snapshots out of production databases into the Warehouse so heavy BI charts never slow live users.',
  whenToUse: [
    'Executive revenue dashboards, user retention funnels, and ad attribution',
    'Storing years of historical events safely separate from your live app DB',
  ],
  connectsWith: ['Data Pipeline (Airflow ETL)', 'Live Event Stream', 'Table Database (SQL)'],
  scalingTip:
    'Never connect live user checkout traffic to your Analytics Warehouse—keep OLTP (live app) and OLAP (analytics) strictly separate.',
  examples: 'Snowflake, Google BigQuery, ClickHouse, AWS Redshift',
  column: 4,
  category: 'core',
  accentClass: 'border-l-blue-500',
  badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  customization: {
    fields: getConfigFieldsForType('data_warehouse'),
    schema: getConfigSchemaForModule('data_warehouse'),
  },
}
