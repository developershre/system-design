import type { ComponentConfigSchema } from './componentConfig.js'
import type { ConfigFieldSpec } from './componentFields.js'
import type { ModuleType } from '../../types.js'

export type ModuleCategory = 'core' | 'aws' | 'devops' | 'automation'

export interface ModuleDefinition {
  type: ModuleType
  label: string
  role: string
  simpleAnalogy: string
  purpose: string
  howItWorks: string
  whenToUse: string[]
  connectsWith: string[]
  scalingTip: string
  examples: string
  column: number
  category: ModuleCategory
  accentClass: string
  badgeClass: string
  customization: {
    fields: ConfigFieldSpec[]
    schema: ComponentConfigSchema
  }
}
