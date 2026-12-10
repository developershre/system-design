import { executeDataStructureCode } from '@/features/dsa/lib/interpreter'
import type {
  DSProblem,
  EfficiencyReport,
  EfficiencyVerdict,
  ExecutionMetrics,
  ExecutionResult,
  ScalingSample,
  TestCaseResult,
} from '@/features/dsa/types'

export interface LiveEvaluationResult {
  execution: ExecutionResult
  efficiency: EfficiencyReport
}

export interface ProblemEvaluationOptions {
  inputArgsJson?: string
}

interface FunctionSpec {
  fnNames: string[]
  defaultArgs: () => unknown[]
  scaleArgs: (n: number) => unknown[]
  tests: Array<{
    label: string
    args: () => unknown[]
    expectedDisplay: string
    verify: (ret: unknown, logs: string[]) => boolean
  }>
}

function normalizeText(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase()
}

function stringifyVal(v: unknown): string {
  if (v === undefined) return 'undefined'
  if (Array.isArray(v)) return `[${v.map(stringifyVal).join(', ')}]`
  if (typeof v === 'object' && v !== null) {
    try {
      return JSON.stringify(v)
    } catch {
      return String(v)
    }
  }
  return String(v)
}

function valuesMatch(actual: unknown, expected: unknown): boolean {
  if (actual === expected) return true
  if (Array.isArray(actual) || Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      Array.isArray(expected) &&
      actual.length === expected.length &&
      actual.every((value, index) => valuesMatch(value, expected[index]))
    )
  }
  if (
    typeof actual === 'object' &&
    actual !== null &&
    typeof expected === 'object' &&
    expected !== null
  ) {
    const actualKeys = Object.keys(actual).sort()
    const expectedKeys = Object.keys(expected).sort()
    return (
      actualKeys.length === expectedKeys.length &&
      actualKeys.every(
        (key, index) =>
          key === expectedKeys[index] &&
          valuesMatch(
            (actual as Record<string, unknown>)[key],
            (expected as Record<string, unknown>)[key],
          ),
      )
    )
  }
  return false
}

function scaleInputArgs(
  args: unknown[],
  size: number,
  inputIndex?: number,
): unknown[] | null {
  const scaled = [...args]
  const index =
    inputIndex ??
    scaled.findIndex(
      (value) => Array.isArray(value) || typeof value === 'string',
    )
  if (index === -1) return null

  const sample = scaled[index]
  if (Array.isArray(sample)) {
    scaled[index] = Array.from({ length: size }, (_, i) =>
      sample.length > 0 ? sample[i % sample.length] : i,
    )
    return scaled
  }

  const text = sample as string
  const pattern = text || 'x'
  let expanded = ''
  while (expanded.length < size) expanded += pattern
  scaled[index] = expanded.slice(0, size)
  return scaled
}

function arrayEq(a: unknown, b: number[]): boolean {
  if (!Array.isArray(a) || a.length !== b.length) return false
  return a.every((v, idx) => Number(v) === b[idx])
}

function sortedPairEq(a: unknown, b: [number, number]): boolean {
  if (!Array.isArray(a) || a.length !== 2) return false
  const [x, y] = [Number(a[0]), Number(a[1])]
  return (x === b[0] && y === b[1]) || (x === b[1] && y === b[0])
}

const FUNCTION_SPECS: Record<string, FunctionSpec> = {
  'two-sum': {
    fnNames: ['twoSum', 'solve'],
    defaultArgs: () => [[11, 2, 15, 7, 9], 9],
    scaleArgs: (n) => {
      const nums = Array.from({ length: n }, (_, i) => i + 1)
      return [nums, nums[n - 2] + nums[n - 1]]
    },
    tests: [
      {
        label: 'nums=[11,2,15,7,9], target=9',
        args: () => [[11, 2, 15, 7, 9], 9],
        expectedDisplay: '[1, 3]',
        verify: (ret) => sortedPairEq(ret, [1, 3]),
      },
      {
        label: 'nums=[3,2,4], target=6',
        args: () => [[3, 2, 4], 6],
        expectedDisplay: '[1, 2]',
        verify: (ret) => sortedPairEq(ret, [1, 2]),
      },
    ],
  },
  'contains-duplicate': {
    fnNames: ['containsDuplicate', 'solve'],
    defaultArgs: () => [[3, 1, 4, 2, 4]],
    scaleArgs: (n) => {
      const nums = Array.from({ length: n }, (_, i) => i)
      nums[n - 1] = 0
      return [nums]
    },
    tests: [
      {
        label: '[3,1,4,2,4]',
        args: () => [[3, 1, 4, 2, 4]],
        expectedDisplay: 'true',
        verify: (ret) => ret === true,
      },
      {
        label: '[1,2,3,4]',
        args: () => [[1, 2, 3, 4]],
        expectedDisplay: 'false',
        verify: (ret) => ret === false,
      },
    ],
  },
  'valid-anagram': {
    fnNames: ['isAnagram', 'validAnagram', 'solve'],
    defaultArgs: () => ['listen', 'silent'],
    scaleArgs: (n) => ['a'.repeat(n), 'a'.repeat(n)],
    tests: [
      {
        label: '"listen", "silent"',
        args: () => ['listen', 'silent'],
        expectedDisplay: 'true',
        verify: (ret) => ret === true,
      },
      {
        label: '"rat", "car"',
        args: () => ['rat', 'car'],
        expectedDisplay: 'false',
        verify: (ret) => ret === false,
      },
    ],
  },
  'maximum-subarray': {
    fnNames: ['maxSubArray', 'maxSubarray', 'solve'],
    defaultArgs: () => [[-2, 1, -3, 4, -1, 2, 1, -5, 4]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => ((i % 5) - 2) * 3)],
    tests: [
      {
        label: '[-2,1,-3,4,-1,2,1,-5,4]',
        args: () => [[-2, 1, -3, 4, -1, 2, 1, -5, 4]],
        expectedDisplay: '6',
        verify: (ret) => Number(ret) === 6,
      },
    ],
  },
  'product-except-self': {
    fnNames: ['productExceptSelf', 'solve'],
    defaultArgs: () => [[1, 2, 3, 4]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => (i % 3) + 1)],
    tests: [
      {
        label: '[1,2,3,4]',
        args: () => [[1, 2, 3, 4]],
        expectedDisplay: '[24, 12, 8, 6]',
        verify: (ret) => arrayEq(ret, [24, 12, 8, 6]),
      },
    ],
  },
  'longest-consecutive-sequence': {
    fnNames: ['longestConsecutive', 'solve'],
    defaultArgs: () => [[100, 4, 200, 1, 3, 2]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => (i * 7) % n)],
    tests: [
      {
        label: '[100,4,200,1,3,2]',
        args: () => [[100, 4, 200, 1, 3, 2]],
        expectedDisplay: '4',
        verify: (ret) => Number(ret) === 4,
      },
    ],
  },
  'valid-palindrome': {
    fnNames: ['isPalindrome', 'validPalindrome', 'solve'],
    defaultArgs: () => [['r', 'a', 'c', 'e', 'c', 'a', 'r']],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 'a' : 'b'))],
    tests: [
      {
        label: '["r","a","c","e","c","a","r"]',
        args: () => [['r', 'a', 'c', 'e', 'c', 'a', 'r']],
        expectedDisplay: 'true',
        verify: (ret) => ret === true,
      },
    ],
  },
  'two-sum-ii': {
    fnNames: ['twoSum', 'twoSumII', 'solve'],
    defaultArgs: () => [[2, 7, 11, 15], 9],
    scaleArgs: (n) => {
      const nums = Array.from({ length: n }, (_, i) => i + 1)
      return [nums, nums[n - 2] + nums[n - 1]]
    },
    tests: [
      {
        label: '[2,7,11,15], target=9',
        args: () => [[2, 7, 11, 15], 9],
        expectedDisplay: '[1, 2]',
        verify: (ret) => arrayEq(ret, [1, 2]),
      },
    ],
  },
  'container-most-water': {
    fnNames: ['maxArea', 'solve'],
    defaultArgs: () => [[1, 8, 6, 2, 5, 4, 8, 3, 7]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => (i % 9) + 1)],
    tests: [
      {
        label: '[1,8,6,2,5,4,8,3,7]',
        args: () => [[1, 8, 6, 2, 5, 4, 8, 3, 7]],
        expectedDisplay: '49',
        verify: (ret) => Number(ret) === 49,
      },
    ],
  },
  'move-zeroes': {
    fnNames: ['moveZeroes', 'solve'],
    defaultArgs: () => [[0, 1, 0, 3, 12]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => (i % 3 === 0 ? 0 : i))],
    tests: [
      {
        label: '[0,1,0,3,12]',
        args: () => [[0, 1, 0, 3, 12]],
        expectedDisplay: '[1, 3, 12, 0, 0]',
        verify: (ret) => arrayEq(ret, [1, 3, 12, 0, 0]),
      },
    ],
  },
  'best-time-stock': {
    fnNames: ['maxProfit', 'solve'],
    defaultArgs: () => [[7, 1, 5, 3, 6, 4]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => ((i * 3) % 11) + 1)],
    tests: [
      {
        label: '[7,1,5,3,6,4]',
        args: () => [[7, 1, 5, 3, 6, 4]],
        expectedDisplay: '5',
        verify: (ret) => Number(ret) === 5,
      },
    ],
  },
  'longest-substring-no-repeat': {
    fnNames: ['lengthOfLongestSubstring', 'solve'],
    defaultArgs: () => ['abcabcbb'],
    scaleArgs: (n) => ['abcdefghij'.repeat(Math.ceil(n / 10)).slice(0, n)],
    tests: [
      {
        label: '"abcabcbb"',
        args: () => ['abcabcbb'],
        expectedDisplay: '3',
        verify: (ret) => Number(ret) === 3,
      },
    ],
  },
  'min-size-subarray-sum': {
    fnNames: ['minSubArrayLen', 'solve'],
    defaultArgs: () => [7, [2, 3, 1, 2, 4, 3]],
    scaleArgs: (n) => [Math.max(5, n), Array.from({ length: n }, () => 2)],
    tests: [
      {
        label: 'target=7, [2,3,1,2,4,3]',
        args: () => [7, [2, 3, 1, 2, 4, 3]],
        expectedDisplay: '2',
        verify: (ret) => Number(ret) === 2,
      },
    ],
  },
  'valid-parentheses': {
    fnNames: ['isValid', 'validParentheses', 'solve'],
    defaultArgs: () => ['{[()]}'],
    scaleArgs: (n) => {
      const half = Math.max(2, Math.floor(n / 2))
      return ['('.repeat(half) + ')'.repeat(half)]
    },
    tests: [
      {
        label: '"{[()]}"',
        args: () => ['{[()]}'],
        expectedDisplay: 'true',
        verify: (ret) => ret === true,
      },
      {
        label: '"{[(])}"',
        args: () => ['{[(])}'],
        expectedDisplay: 'false',
        verify: (ret) => ret === false,
      },
    ],
  },
  'eval-rpn': {
    fnNames: ['evalRPN', 'solve'],
    defaultArgs: () => [['2', '1', '+', '3', '*']],
    scaleArgs: (n) => {
      const tokens = ['1']
      for (let i = 1; i < n; i++) {
        tokens.push('2', '+')
      }
      return [tokens]
    },
    tests: [
      {
        label: '["2","1","+","3","*"]',
        args: () => [['2', '1', '+', '3', '*']],
        expectedDisplay: '9',
        verify: (ret) => Number(ret) === 9,
      },
    ],
  },
  'daily-temperatures': {
    fnNames: ['dailyTemperatures', 'solve'],
    defaultArgs: () => [[73, 74, 75, 71, 69, 72, 76, 73]],
    scaleArgs: (n) => [Array.from({ length: n }, (_, i) => 70 + (i % 10))],
    tests: [
      {
        label: '[73,74,75,71,69,72,76,73]',
        args: () => [[73, 74, 75, 71, 69, 72, 76, 73]],
        expectedDisplay: '[1, 1, 4, 2, 1, 1, 0, 0]',
        verify: (ret) => arrayEq(ret, [1, 1, 4, 2, 1, 1, 0, 0]),
      },
    ],
  },
  'binary-search': {
    fnNames: ['search', 'binarySearch', 'solve'],
    defaultArgs: () => [[4, 11, 18, 25, 33, 42, 57, 68], 42],
    scaleArgs: (n) => {
      const nums = Array.from({ length: n }, (_, i) => i * 2 + 1)
      return [nums, nums[Math.floor(n * 0.75)]]
    },
    tests: [
      {
        label: '[4,11,18,25,33,42,57,68], target=42',
        args: () => [[4, 11, 18, 25, 33, 42, 57, 68], 42],
        expectedDisplay: '5',
        verify: (ret) => Number(ret) === 5,
      },
      {
        label: '[4,11,18,25], target=99',
        args: () => [[4, 11, 18, 25], 99],
        expectedDisplay: '-1',
        verify: (ret) => Number(ret) === -1,
      },
    ],
  },
  'search-rotated-array': {
    fnNames: ['search', 'solve'],
    defaultArgs: () => [[4, 5, 6, 7, 0, 1, 2], 0],
    scaleArgs: (n) => {
      const pivot = Math.floor(n / 2)
      const nums = [
        ...Array.from({ length: n - pivot }, (_, i) => pivot + i),
        ...Array.from({ length: pivot }, (_, i) => i),
      ]
      return [nums, 1]
    },
    tests: [
      {
        label: '[4,5,6,7,0,1,2], target=0',
        args: () => [[4, 5, 6, 7, 0, 1, 2], 0],
        expectedDisplay: '4',
        verify: (ret) => Number(ret) === 4,
      },
    ],
  },
  'find-min-rotated-array': {
    fnNames: ['findMin', 'solve'],
    defaultArgs: () => [[3, 4, 5, 1, 2]],
    scaleArgs: (n) => {
      const pivot = Math.floor(n / 2)
      return [[
        ...Array.from({ length: n - pivot }, (_, i) => pivot + i + 1),
        ...Array.from({ length: pivot }, (_, i) => i + 1),
      ]]
    },
    tests: [
      {
        label: '[3,4,5,1,2]',
        args: () => [[3, 4, 5, 1, 2]],
        expectedDisplay: '1',
        verify: (ret) => Number(ret) === 1,
      },
    ],
  },
}

const IMPERATIVE_EXPECTED_PATTERNS: Record<string, string[]> = {
  'two-sum': ['1,3', '[1, 3]'],
  'contains-duplicate': ['true', '4'],
  'valid-anagram': ['true'],
  'maximum-subarray': ['6'],
  'product-except-self': ['24,12,8,6'],
  'longest-consecutive-sequence': ['4'],
  'valid-palindrome': ['true'],
  'two-sum-ii': ['1,2'],
  'container-most-water': ['49'],
  'move-zeroes': ['1,3,12,0,0'],
  'best-time-stock': ['5'],
  'longest-substring-no-repeat': ['3'],
  'min-size-subarray-sum': ['2'],
  'valid-parentheses': ['true'],
  'min-stack': ['-3', '-2'],
  'eval-rpn': ['9'],
  'daily-temperatures': ['1,1,4,2,1,1,0,0'],
  'sliding-window-limiter': ['429', '200'],
  'binary-search': ['5'],
  'search-rotated-array': ['4'],
  'find-min-rotated-array': ['1'],
  'reverse-linked-list': ['5,4,3,2,1'],
  'merge-two-sorted-lists': ['1,1,2,3,4,4'],
  'remove-nth-from-end': ['10,20,30,50'],
  'lru-cache': ['101', '3'],
  'invert-binary-tree': ['inverted'],
  'max-depth-binary-tree': ['3'],
  'level-order-traversal': ['[3],[9,20],[15,7]', '3,9,20,15,7'],
  'kth-smallest-bst': ['3'],
  'bst-operations': ['bstupdatedcleanly'],
  'bfs-service-routing': ['edge', 'postgres'],
  'course-schedule-cycle': ['false'],
  'dfs-clone-graph': ['n1', 'n4'],
}

// Cache optimal solution baseline metrics per problem ID
const baselineCache = new Map<string, ExecutionMetrics>()

function getBaselineMetrics(problem: DSProblem): ExecutionMetrics | null {
  const cached = baselineCache.get(problem.id)
  if (cached) return cached
  const firstCase = problem.testCases?.[0]
  const res = executeDataStructureCode(problem.solutionCode, {
    problemKind: problem.kind,
    suppressStepRecording: true,
    ...(problem.functionName && firstCase
      ? {
          injectedCall: {
            fnName: problem.functionName,
            args: firstCase.args,
          },
        }
      : {}),
  })
  if (!res.error && res.metrics) {
    baselineCache.set(problem.id, res.metrics)
    return res.metrics
  }
  return null
}

function classifyComplexityFromSeries(series: ScalingSample[]): string | null {
  if (series.length < 2) return null
  const first = series[0]
  const last = series[series.length - 1]
  if (first.ops <= 0 || last.ops <= 0 || last.n <= first.n) return null
  const ratioN = last.n / first.n
  const ratioOps = Math.max(1, last.ops / first.ops)
  const exp = Math.log(ratioOps) / Math.log(ratioN)

  if (exp < 0.25) return 'O(1)'
  if (exp < 0.65) return 'O(log n)'
  if (exp < 1.25) return 'O(n)'
  if (exp < 1.65) return 'O(n log n)'
  return 'O(n²)'
}

function estimateImperativeTime(
  problem: DSProblem,
  metrics: ExecutionMetrics,
  baseline: ExecutionMetrics | null,
): string {
  if (problem.timeComplexity.includes('O(1)') && metrics.maxLoopDepth === 0) {
    return 'O(1)'
  }
  if (
    problem.topic === 'Binary Search' &&
    metrics.maxLoopDepth <= 1 &&
    (!baseline || metrics.ops <= baseline.ops * 1.6)
  ) {
    return 'O(log n)'
  }
  if (metrics.maxLoopDepth === 0) return 'O(1)'
  if (metrics.maxLoopDepth === 1) return 'O(n)'
  // Nested loops can still be O(n) amortized (sliding window, monotonic stack, BFS/DFS)
  if (baseline && metrics.ops <= baseline.ops * 1.6) {
    return problem.timeComplexity
  }
  return `O(n^${Math.min(3, metrics.maxLoopDepth)})`
}

function estimateSpaceComplexity(
  source: string,
  metrics: ExecutionMetrics,
): string {
  const usesAuxStruct =
    /\bnew\s+(HashMap|Map|Set|Stack|Queue|LinkedList|BinaryTree|Graph|DSHashMap|DSStack|DSQueue|DSLinkedList)\b/.test(
      source,
    ) ||
    metrics.allocations > 1 ||
    metrics.maxCallDepth > 2

  if (!usesAuxStruct && metrics.maxCallDepth <= 1) {
    return 'O(1)'
  }
  if (metrics.maxCallDepth > 2 && !usesAuxStruct) {
    return 'O(h)'
  }
  return 'O(n)'
}

function complexityRank(bigO: string): number {
  const lower = bigO.toLowerCase()
  if (lower.includes('1)')) return 1
  if (lower.includes('log n)') && !lower.includes('n log')) return 2
  if (lower.includes('h)') || lower.includes('k)')) return 2.5
  if (lower.includes('n)') || lower.includes('n + m') || lower.includes('v + e') || lower.includes('v)')) return 3
  if (lower.includes('n log')) return 4
  if (lower.includes('n²') || lower.includes('n^2')) return 5
  if (lower.includes('n^3')) return 6
  return 3
}

function detectCandidateFn(source: string, problemId: string, detectedFns: string[]): string | null {
  if (detectedFns.length === 0) return null
  const spec = FUNCTION_SPECS[problemId]
  if (spec) {
    for (const candidate of spec.fnNames) {
      if (detectedFns.includes(candidate)) return candidate
    }
  }
  // Only auto-invoke when top-level code didn't already call the function
  const fnName = detectedFns[0]
  const callMatches = source.match(new RegExp(`\\b${fnName}\\s*\\(`, 'g'))
  if (callMatches && callMatches.length >= 2) return null
  return fnName
}

function checkImperativeOutput(problemId: string, logs: string[]): boolean {
  const joined = normalizeText(logs.join(' '))
  if (!joined) return false
  const patterns = IMPERATIVE_EXPECTED_PATTERNS[problemId]
  if (!patterns || patterns.length === 0) return logs.length > 0
  return patterns.some((pat) => joined.includes(normalizeText(pat)))
}

/**
 * Executes user code with problem context, auto-invokes pure functions when needed,
 * runs correctness tests, and measures empirical time/space efficiency live.
 */
export function evaluateProblemCode(
  source: string,
  problem: DSProblem,
  options: ProblemEvaluationOptions = {},
): LiveEvaluationResult {
  const baseline = getBaselineMetrics(problem)
  let inputArgs: unknown[] = []
  let inputError: string | undefined

  if (problem.metadataOnly || problem.functionName) {
    try {
      const parsed = JSON.parse(options.inputArgsJson ?? '[[]]') as unknown
      if (!Array.isArray(parsed)) {
        inputError = 'Function arguments must be a JSON array.'
      } else {
        inputArgs = parsed
      }
    } catch {
      inputError = 'Function arguments must be valid JSON.'
    }
  }

  // First run user code directly
  let execution = inputError
    ? { steps: [], logs: [], error: { message: inputError } }
    : executeDataStructureCode(source, {
        problemKind: problem.kind,
      })

  let autoInvokedFn: string | undefined
  const detectedFns = execution.metrics?.detectedFunctions ?? []
  const candidateFn = !execution.error
    ? problem.functionName && detectedFns.includes(problem.functionName)
      ? problem.functionName
      : detectCandidateFn(source, problem.id, detectedFns)
    : null
  const spec = FUNCTION_SPECS[problem.id]

  // If the user wrote a function (e.g. `function twoSum(nums, target)`) with no top-level output/steps,
  // auto-invoke it with the problem's instrumented inputs so the canvas comes alive immediately!
  if (
    candidateFn &&
    (spec || problem.testCases?.length || problem.metadataOnly) &&
    execution.steps.length === 0 &&
    execution.logs.length === 0
  ) {
    autoInvokedFn = candidateFn
    execution = executeDataStructureCode(source, {
      problemKind: problem.kind,
      injectedCall: {
        fnName: candidateFn,
        args: problem.functionName
          ? inputArgs
          : spec?.defaultArgs() ?? problem.testCases?.[0]?.args ?? inputArgs,
      },
    })
  }

  if (execution.error) {
    return {
      execution,
      efficiency: {
        score: 0,
        verdict: 'Error',
        estimatedTime: '—',
        estimatedSpace: '—',
        targetTime: problem.timeComplexity,
        targetSpace: problem.spaceComplexity,
        summary: execution.error.line
          ? `Line ${execution.error.line}: ${execution.error.message}`
          : execution.error.message,
        tip: 'Fix the syntax or runtime error to run live efficiency profiling.',
        ops: execution.metrics?.ops ?? 0,
        comparisons: execution.metrics?.comparisons ?? 0,
        reads: execution.metrics?.reads ?? 0,
        writes: execution.metrics?.writes ?? 0,
        maxAuxItems: execution.metrics?.maxAuxItems ?? 0,
        maxCallDepth: execution.metrics?.maxCallDepth ?? 0,
        durationMs: execution.metrics?.durationMs ?? 0,
        scalingSeries: [],
        testResults: [],
        outputSummary: 'Execution halted',
        autoInvokedFn,
      },
    }
  }

  const metrics: ExecutionMetrics = execution.metrics ?? {
    ops: 0,
    comparisons: 0,
    reads: 0,
    writes: 0,
    allocations: 0,
    maxAuxItems: 0,
    maxCallDepth: 0,
    durationMs: 0,
    maxLoopDepth: 0,
    detectedFunctions: [],
  }

  // Run checks and scaling from the selected problem's data.
  const testResults: TestCaseResult[] = []
  const scalingSeries: ScalingSample[] = []
  let allTestsPassed = false

  if (problem.metadataOnly && !problem.testCases?.length) {
    const outputSummary =
      metrics.returnValue !== undefined
        ? `return ${stringifyVal(metrics.returnValue)}`
        : execution.logs.length > 0
          ? execution.logs[execution.logs.length - 1]
          : `${execution.steps.length} trace steps`
    return {
      execution,
      efficiency: {
        score: execution.steps.length > 0 || execution.logs.length > 0 ? 50 : 0,
        verdict: 'Incomplete',
        estimatedTime: 'Not measured',
        estimatedSpace: 'Not measured',
        targetTime: 'Not rated',
        targetSpace: 'Not rated',
        summary: 'Execution is visualized locally; this catalog entry has no built-in correctness tests.',
        tip: 'Add a function call with JSON arguments and compare the result with the official examples.',
        ops: metrics.ops,
        comparisons: metrics.comparisons,
        reads: metrics.reads,
        writes: metrics.writes,
        maxAuxItems: metrics.maxAuxItems,
        maxCallDepth: metrics.maxCallDepth,
        durationMs: metrics.durationMs,
        scalingSeries,
        testResults,
        outputSummary,
        autoInvokedFn,
      },
    }
  }

  if (candidateFn && spec) {
    for (const test of spec.tests) {
      const testRun = executeDataStructureCode(source, {
        problemKind: problem.kind,
        suppressStepRecording: true,
        injectedCall: {
          fnName: candidateFn,
          args: test.args(),
        },
      })
      const actualVal = testRun.metrics?.returnValue
      const passed = !testRun.error && test.verify(actualVal, testRun.logs)
      testResults.push({
        label: test.label,
        passed,
        actual: testRun.error ? 'Error' : stringifyVal(actualVal),
        expected: test.expectedDisplay,
      })
    }
    allTestsPassed = testResults.length > 0 && testResults.every((t) => t.passed)

    // Empirical scaling across n = 8, 24, 64
    for (const n of [8, 24, 64]) {
      const scaledRun = executeDataStructureCode(source, {
        problemKind: problem.kind,
        suppressStepRecording: true,
        injectedCall: {
          fnName: candidateFn,
          args: spec.scaleArgs(n),
        },
      })
      if (!scaledRun.error && scaledRun.metrics) {
        scalingSeries.push({
          n,
          ops: scaledRun.metrics.ops,
          durationMs: scaledRun.metrics.durationMs,
        })
      }
    }
  } else if (candidateFn && problem.testCases?.length) {
    for (const test of problem.testCases) {
      const testRun = executeDataStructureCode(source, {
        problemKind: problem.kind,
        suppressStepRecording: true,
        injectedCall: {
          fnName: candidateFn,
          args: test.args,
        },
      })
      const actualVal = testRun.metrics?.returnValue
      testResults.push({
        label: test.label,
        passed: !testRun.error && valuesMatch(actualVal, test.expected),
        actual: testRun.error ? 'Error' : stringifyVal(actualVal),
        expected: stringifyVal(test.expected),
      })
    }
    allTestsPassed =
      testResults.length > 0 && testResults.every((test) => test.passed)

    const firstCase = problem.testCases[0]
    const scalingCases =
      problem.scalingCases ??
      [8, 24, 64]
        .map((size) => ({
          size,
          args: scaleInputArgs(
            firstCase.args,
            size,
            problem.scaleInputIndex,
          ),
        }))
        .filter(
          (scaleCase): scaleCase is { size: number; args: unknown[] } =>
            scaleCase.args !== null,
        )
    for (const scaleCase of scalingCases) {
      const scaledRun = executeDataStructureCode(source, {
        problemKind: problem.kind,
        suppressStepRecording: true,
        injectedCall: {
          fnName: candidateFn,
          args: scaleCase.args,
        },
      })
      if (!scaledRun.error && scaledRun.metrics) {
        scalingSeries.push({
          n: scaleCase.size,
          ops: scaledRun.metrics.ops,
          durationMs: scaledRun.metrics.durationMs,
        })
      }
    }
  } else {
    const matched = checkImperativeOutput(problem.id, execution.logs)
    allTestsPassed = matched
    testResults.push({
      label: problem.exampleInput,
      passed: matched,
      actual: execution.logs.length > 0 ? execution.logs[execution.logs.length - 1] : 'No output logged',
      expected: problem.exampleOutput,
    })
  }

  const empiricalTime =
    classifyComplexityFromSeries(scalingSeries) ??
    estimateImperativeTime(problem, metrics, baseline)
  const estimatedSpace = estimateSpaceComplexity(source, metrics)

  const targetRank = complexityRank(problem.timeComplexity)
  const actualRank = complexityRank(empiricalTime)

  let score = 100
  let verdict: EfficiencyVerdict = 'Optimal'
  let summary = ''
  let tip: string | undefined

  if (!source.trim() || (!allTestsPassed && execution.steps.length <= 2 && execution.logs.length === 0)) {
    score = 20
    verdict = 'Incomplete'
    summary = `Write your solution logic to evaluate against ${problem.timeComplexity} target complexity.`
    tip = `Aim for ${problem.timeComplexity} time and ${problem.spaceComplexity} space.`
  } else if (!allTestsPassed) {
    score = Math.max(35, Math.min(65, actualRank <= targetRank ? 60 : 42))
    verdict = 'Incomplete'
    summary = `Executed ${metrics.ops} ops (${empiricalTime}), but output does not yet match ${problem.exampleOutput}.`
    tip = `Log or return the expected result (${problem.exampleOutput}) to verify correctness.`
  } else if (actualRank > targetRank + 0.5 || (baseline && metrics.ops > baseline.ops * 2.8)) {
    score = actualRank >= 5 && targetRank <= 3 ? 58 : 72
    verdict = 'Suboptimal'
    summary = `Passes tests in ${metrics.ops} ops (~${empiricalTime}), slower than optimal ${problem.timeComplexity}.`
    tip =
      problem.topic === 'Binary Search'
        ? 'Halve [low, high] using mid each iteration instead of linear scanning for O(log n).'
        : problem.topic === 'Arrays & Hashing' || problem.id === 'lru-cache'
          ? 'Use HashMap / Map / Set for O(1) lookups instead of nested O(n²) scans.'
          : `Reduce nested iterations or redundant lookups to match ${problem.timeComplexity}.`
  } else if (baseline && metrics.ops > baseline.ops * 1.45) {
    score = 86
    verdict = 'Good'
    summary = `Correct ${empiricalTime} solution (${metrics.ops} ops in ${metrics.durationMs}ms). Slight constant-factor overhead vs baseline.`
  } else {
    score = Math.min(100, Math.max(92, 98 - (complexityRank(estimatedSpace) > complexityRank(problem.spaceComplexity) ? 4 : 0)))
    verdict = 'Optimal'
    summary = `Optimal ${empiricalTime} time & ${estimatedSpace} space — ${metrics.ops} ops in ${metrics.durationMs}ms.`
  }

  const outputSummary =
    metrics.returnValue !== undefined
      ? `return ${stringifyVal(metrics.returnValue)}`
      : execution.logs.length > 0
        ? execution.logs[execution.logs.length - 1]
        : `${execution.steps.length} trace steps`

  return {
    execution,
    efficiency: {
      score,
      verdict,
      estimatedTime: empiricalTime,
      estimatedSpace,
      targetTime: problem.timeComplexity,
      targetSpace: problem.spaceComplexity,
      summary,
      tip,
      ops: metrics.ops,
      comparisons: metrics.comparisons,
      reads: metrics.reads,
      writes: metrics.writes,
      maxAuxItems: metrics.maxAuxItems,
      maxCallDepth: metrics.maxCallDepth,
      durationMs: metrics.durationMs,
      scalingSeries,
      testResults,
      outputSummary,
      autoInvokedFn,
    },
  }
}
