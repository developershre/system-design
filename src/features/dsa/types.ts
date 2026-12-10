export type DataStructureKind =
  | 'array'
  | 'linked_list'
  | 'stack'
  | 'queue'
  | 'binary_tree'
  | 'graph'
  | 'hash_map'

export type HighlightRole = 'active' | 'compare' | 'found' | 'inserted' | 'removed'

export interface ArraySnapshot {
  kind: 'array'
  name: string
  items: Array<string | number | boolean | null>
  highlights: Record<number, HighlightRole>
  pointers?: Record<string, number>
  omitted?: number
}

export interface LinkedListNodeSnap {
  id: string
  value: string | number | boolean | null
  highlight?: HighlightRole
}

export interface LinkedListSnapshot {
  kind: 'linked_list'
  name: string
  nodes: LinkedListNodeSnap[]
}

export interface StackSnapshot {
  kind: 'stack'
  name: string
  items: Array<string | number | boolean | null>
  highlightTop?: HighlightRole
  omitted?: number
}

export interface QueueSnapshot {
  kind: 'queue'
  name: string
  items: Array<string | number | boolean | null>
  highlightFront?: HighlightRole
  highlightRear?: HighlightRole
  omitted?: number
}

export interface BinaryTreeNodeSnap {
  id: string
  value: number | string
  leftId: string | null
  rightId: string | null
  highlight?: HighlightRole
}

export interface BinaryTreeSnapshot {
  kind: 'binary_tree'
  name: string
  rootId: string | null
  nodes: Record<string, BinaryTreeNodeSnap>
  traversalOrder?: Array<number | string>
  traversalLabel?: 'In-order' | 'Level order'
}

export interface GraphNodeSnap {
  id: string
  label: string
  highlight?: HighlightRole
}

export interface GraphEdgeSnap {
  from: string
  to: string
  weight?: number
  directed: boolean
  highlight?: HighlightRole
}

export interface GraphSnapshot {
  kind: 'graph'
  name: string
  directed: boolean
  nodes: GraphNodeSnap[]
  edges: GraphEdgeSnap[]
  traversalOrder?: string[]
}

export interface HashMapEntrySnap {
  key: string
  value: string | number | boolean | null
  highlight?: HighlightRole
}

export interface HashMapSnapshot {
  kind: 'hash_map'
  name: string
  capacity: number
  buckets: HashMapEntrySnap[][]
  lastHashedKey?: { key: string; bucket: number }
}

export type VisualValue =
  | null
  | string
  | number
  | boolean
  | { kind: 'array'; items: VisualValue[]; omitted?: number }
  | {
      kind: 'object'
      entries: Array<{ key: string; value: VisualValue }>
      omitted?: number
    }
  | { kind: 'special'; value: string }

export interface VariablesSnapshot {
  kind: 'variables'
  name: string
  entries: Array<{ name: string; value: VisualValue }>
}

export type StructureSnapshot =
  | ArraySnapshot
  | LinkedListSnapshot
  | StackSnapshot
  | QueueSnapshot
  | BinaryTreeSnapshot
  | GraphSnapshot
  | HashMapSnapshot
  | VariablesSnapshot

export interface ExecutionStep {
  index: number
  line: number
  label: string
  structures: StructureSnapshot[]
  logs: string[]
}

export interface ExecutionMetrics {
  ops: number
  comparisons: number
  reads: number
  writes: number
  allocations: number
  maxAuxItems: number
  maxCallDepth: number
  durationMs: number
  maxLoopDepth: number
  detectedFunctions: string[]
  returnValue?: unknown
}

export interface ExecutionResult {
  steps: ExecutionStep[]
  logs: string[]
  error: { message: string; line?: number } | null
  metrics?: ExecutionMetrics
}

export interface ScalingSample {
  n: number
  ops: number
  durationMs: number
}

export interface TestCaseResult {
  label: string
  passed: boolean
  actual: string
  expected: string
}

export type EfficiencyVerdict = 'Optimal' | 'Good' | 'Suboptimal' | 'Incomplete' | 'Error'

export interface EfficiencyReport {
  score: number
  verdict: EfficiencyVerdict
  estimatedTime: string
  estimatedSpace: string
  targetTime: string
  targetSpace: string
  summary: string
  tip?: string
  ops: number
  comparisons: number
  reads: number
  writes: number
  maxAuxItems: number
  maxCallDepth: number
  durationMs: number
  scalingSeries: ScalingSample[]
  testResults: TestCaseResult[]
  outputSummary: string
  autoInvokedFn?: string
}

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard'

export type ProblemTopic =
  | 'Arrays & Hashing'
  | 'Two Pointers'
  | 'Sliding Window'
  | 'Stack & Queue'
  | 'Binary Search'
  | 'Linked List'
  | 'Trees'
  | 'Graphs'

export interface LeetCodeProblemMetadata {
  frontendId: number
  slug: string
  title: string
  difficulty: DifficultyLevel
  topics: string[]
  url: string
}

export interface LeetCodeProblemStatement {
  title: string
  problem_id: string
  frontend_id: string
  difficulty: string
  problem_slug: string
  topics: string[]
  description: string
  examples: Array<{
    example_num: number
    example_text: string
  }>
  constraints: string[]
}

export interface DSProblemTestCase {
  label: string
  args: unknown[]
  expected: unknown
}

export interface DSProblemScaleCase {
  size: number
  args: unknown[]
}

export interface DSProblem {
  id: string
  lcNumber: number
  displayCode?: string
  title: string
  difficulty: DifficultyLevel
  topic: ProblemTopic
  kind: DataStructureKind
  timeComplexity: string
  spaceComplexity: string
  description: string
  exampleInput: string
  exampleOutput: string
  constraints?: string[]
  hints?: string[]
  starterCode: string
  solutionCode: string
  functionName?: string
  testCases?: DSProblemTestCase[]
  scalingCases?: DSProblemScaleCase[]
  scaleInputIndex?: number
  topics?: string[]
  slug?: string
  externalUrl?: string
  metadataOnly?: boolean
  statementAvailable?: boolean
  solutionAvailable?: boolean
  pairedArchitectureId?: string
  pairedArchitectureTitle?: string
  pairedArchitectureWhy?: string
}

export interface DSPreset {
  id: DataStructureKind
  label: string
  shortLabel: string
  description: string
  code: string
}
