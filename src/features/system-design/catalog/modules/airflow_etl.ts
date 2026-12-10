import { getConfigSchemaForModule } from '../lib/componentConfig.js'
import { getConfigFieldsForType } from '../lib/componentFields.js'
import type { ModuleDefinition } from '../lib/moduleDefinition.js'

export const airflow_etlDefinition: ModuleDefinition = {
  type: 'airflow_etl',
  label: 'Data Pipeline (Airflow ETL)',
  role: 'Scheduled jobs that clean & move data',
  simpleAnalogy: 'Like an overnight factory conveyor belt washing raw ingredients, sorting them cleanly, and stocking the warehouse.',
  purpose:
    'Schedules step-by-step data pipelines (DAGs) to extract raw records, clean/transform them, generate AI embeddings, and load warehouses.',
  howItWorks:
    'Runs dependent tasks in strict order every hour/night—retrying failed steps and alerting data teams if upstream data looks broken.',
  whenToUse: [
    'Syncing daily data from SQL/Stripe into an Analytics Warehouse',
    'Chunking & embedding company PDFs into an AI Memory DB (Vector)',
  ],
  connectsWith: ['Table Database (SQL)', 'Analytics Warehouse', 'AI Memory DB (Vector)'],
  scalingTip:
    'Design each ETL run to overwrite/upsert a specific date partition cleanly so re-running yesterday’s job never duplicates rows.',
  examples: 'Apache Airflow, Dagster, Prefect, dbt',
  column: 3,
  category: 'automation',
  accentClass: 'border-l-teal-500',
  badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  customization: {
    fields: getConfigFieldsForType('airflow_etl'),
    schema: getConfigSchemaForModule('airflow_etl'),
  },
}
