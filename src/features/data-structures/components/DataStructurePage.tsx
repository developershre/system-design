import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Cpu,
  Gauge,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
  Zap,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { StructureVisualizer } from '@/features/data-structures/components/StructureVisualizer'
import {
  evaluateProblemCode,
  type LiveEvaluationResult,
} from '@/features/data-structures/lib/evaluator'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import type {
  DSProblem,
  DifficultyLevel,
  EfficiencyVerdict,
} from '@/features/data-structures/types'
import { AppTopNav } from '@/features/home/components/AppTopNav'
import { lessonKeyForProblem } from '@/features/learning/curriculum'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import { cn } from 'cn'

type CodeMode = 'solution' | 'starter'

const TOPIC_GROUPS = [
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack & Queue',
  'Binary Search',
  'Linked List',
  'Trees',
  'Graphs',
] as const

const SPEED_OPTIONS = [
  { label: '0.5x', ms: 1100 },
  { label: '1x', ms: 600 },
  { label: '2x', ms: 260 },
] as const

function difficultyBadgeClass(level: DifficultyLevel): string {
  switch (level) {
    case 'Easy':
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    case 'Medium':
      return 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
    case 'Hard':
      return 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
  }
}

function verdictDotClass(verdict: EfficiencyVerdict): string {
  switch (verdict) {
    case 'Optimal':
      return 'bg-emerald-500'
    case 'Good':
      return 'bg-sky-500'
    case 'Suboptimal':
      return 'bg-amber-500'
    case 'Error':
      return 'bg-rose-500'
    case 'Incomplete':
      return 'bg-muted-foreground/45'
  }
}

function verdictBadgeClass(verdict: EfficiencyVerdict): string {
  switch (verdict) {
    case 'Optimal':
      return 'border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
    case 'Good':
      return 'border-sky-500/45 bg-sky-500/15 text-sky-700 dark:text-sky-300'
    case 'Suboptimal':
      return 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300'
    case 'Incomplete':
      return 'border-border bg-muted text-muted-foreground'
    case 'Error':
      return 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300'
  }
}

/**
 * Route component reading optional ?problem= and ?mode= search params cleanly.
 */
export function DataStructurePage() {
  const search = useSearch({ strict: false }) as { problem?: string; mode?: string }
  const initialProblem =
    DS_PROBLEMS.find((p) => p.id === search.problem) ?? DS_PROBLEMS[0]
  const initialMode: CodeMode = search.mode === 'starter' ? 'starter' : 'solution'

  return (
    <DataStructureWorkspace
      key={`${initialProblem.id}:${initialMode}`}
      initialProblem={initialProblem}
      initialMode={initialMode}
    />
  )
}

function DataStructureWorkspace({
  initialProblem,
  initialMode,
}: {
  initialProblem: DSProblem
  initialMode: CodeMode
}) {
  const {
    completedLessonIds,
    toggleLessonComplete,
    createSampleAndOpen,
  } = useWorkspace()

  const [selectedProblemId, setSelectedProblemId] = useState<string>(initialProblem.id)
  const [codeMode, setCodeMode] = useState<CodeMode>(initialMode)
  const activeProblemIdx = useMemo(() => {
    const foundIdx = DS_PROBLEMS.findIndex((p) => p.id === selectedProblemId)
    return foundIdx >= 0 ? foundIdx : 0
  }, [selectedProblemId])
  const activeProblem = DS_PROBLEMS[activeProblemIdx]
  const nextProblem = DS_PROBLEMS[(activeProblemIdx + 1) % DS_PROBLEMS.length]
  const isLessonComplete = completedLessonIds.includes(lessonKeyForProblem(activeProblem.id))

  const initialSource =
    initialMode === 'starter' ? initialProblem.starterCode : initialProblem.solutionCode
  const [code, setCode] = useState<string>(initialSource)
  const [evaluation, setEvaluation] = useState<LiveEvaluationResult>(() =>
    evaluateProblemCode(initialSource, initialProblem),
  )
  const [stepIndex, setStepIndex] = useState<number>(() =>
    Math.max(0, evaluation.execution.steps.length - 1),
  )
  const [isPlaying, setIsPlaying] = useState(false)
  const [liveAutoRun, setLiveAutoRun] = useState(true)
  const [speedMs, setSpeedMs] = useState<number>(600)

  const [showConsole, setShowConsole] = useState(false)
  const [statsOpen, setStatsOpen] = useState(false)
  const [briefOpen, setBriefOpen] = useState(false)

  const gutterRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastEvaluatedKeyRef = useRef<string>(`${initialProblem.id}::${initialSource}`)

  const result = evaluation.execution
  const efficiency = evaluation.efficiency
  const lines = useMemo(() => code.split('\n'), [code])
  const currentStep = result.steps[stepIndex] ?? null
  const activeExecLine = currentStep?.line
  const activeLogs = currentStep?.logs ?? result.logs
  const maxScaledOps = Math.max(1, ...efficiency.scalingSeries.map((s) => s.ops))
  const passedCount = efficiency.testResults.filter((t) => t.passed).length

  const loadProblem = (problem: DSProblem, mode: CodeMode, autoPlay = true) => {
    const nextSource = mode === 'starter' ? problem.starterCode : problem.solutionCode
    lastEvaluatedKeyRef.current = `${problem.id}::${nextSource}`
    setSelectedProblemId(problem.id)
    setCodeMode(mode)
    setCode(nextSource)
    const next = evaluateProblemCode(nextSource, problem)
    setEvaluation(next)
    setStepIndex(0)
    setIsPlaying(autoPlay && next.execution.steps.length > 1)
  }

  const runCode = (sourceText = code, autoPlay = true) => {
    lastEvaluatedKeyRef.current = `${activeProblem.id}::${sourceText}`
    const next = evaluateProblemCode(sourceText, activeProblem)
    setEvaluation(next)
    setStepIndex(0)
    setIsPlaying(autoPlay && next.execution.steps.length > 1)
  }

  // Live debounced execution as the user writes code
  useEffect(() => {
    if (!liveAutoRun) return
    const key = `${activeProblem.id}::${code}`
    if (key === lastEvaluatedKeyRef.current) return

    const timer = window.setTimeout(() => {
      lastEvaluatedKeyRef.current = key
      const next = evaluateProblemCode(code, activeProblem)
      setEvaluation(next)
      setIsPlaying(false)
      setStepIndex(Math.max(0, next.execution.steps.length - 1))
    }, 240)

    return () => window.clearTimeout(timer)
  }, [code, activeProblem, liveAutoRun])

  useEffect(() => {
    if (!isPlaying || result.steps.length <= 1) return
    if (stepIndex >= result.steps.length - 1) return
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = Math.min(result.steps.length - 1, prev + 1)
        if (next >= result.steps.length - 1) {
          setIsPlaying(false)
        }
        return next
      })
    }, speedMs)
    return () => window.clearTimeout(timer)
  }, [isPlaying, stepIndex, result.steps.length, speedMs])

  const syncGutterScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      runCode(code, true)
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const el = e.currentTarget
      const start = el.selectionStart
      const end = el.selectionEnd
      const nextCode = `${code.slice(0, start)}  ${code.slice(end)}`
      setCode(nextCode)
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2
      })
    }
  }

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      {/* Minimal Top Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2 md:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select problem"
            value={activeProblem.id}
            onChange={(e) => {
              const found = DS_PROBLEMS.find((p) => p.id === e.target.value)
              if (found) loadProblem(found, codeMode, true)
            }}
            className="h-8 max-w-64 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground outline-none"
          >
            {TOPIC_GROUPS.map((topic) => (
              <optgroup key={topic} label={topic}>
                {DS_PROBLEMS.filter((p) => p.topic === topic).map((p) => (
                  <option key={p.id} value={p.id}>
                    LC #{p.lcNumber} · {p.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="flex items-center rounded-lg border border-border bg-muted/60 p-0.5">
            <button
              type="button"
              onClick={() => loadProblem(activeProblem, 'starter', false)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                codeMode === 'starter'
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Starter
            </button>
            <button
              type="button"
              onClick={() => loadProblem(activeProblem, 'solution', true)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                codeMode === 'solution'
                  ? 'bg-card text-foreground shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Solution
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => setBriefOpen(true)}
            className="h-8 gap-1.5 px-2.5 text-[11px]"
          >
            <BookOpen className="size-3.5" aria-hidden="true" />
            <span>Problem</span>
          </Button>

          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => setStatsOpen(true)}
            className="h-8 gap-1.5 px-2.5 font-mono text-[11px]"
          >
            <span
              aria-hidden="true"
              className={cn('size-2 rounded-full', verdictDotClass(efficiency.verdict))}
            />
            <Gauge className="size-3.5" aria-hidden="true" />
            <span>Stats</span>
            <span className="text-muted-foreground">
              {efficiency.score}/100
            </span>
          </Button>

          <Button
            type="button"
            size="xs"
            variant={showConsole ? 'secondary' : 'outline'}
            aria-pressed={showConsole}
            onClick={() => setShowConsole((v) => !v)}
            className="h-8 gap-1.5 px-2.5 text-[11px]"
          >
            <Terminal className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Console</span>
            {activeLogs.length > 0 && (
              <span className="font-mono text-[10px] text-muted-foreground">
                ({activeLogs.length})
              </span>
            )}
          </Button>

          <Button
            type="button"
            size="icon-xs"
            variant={isLessonComplete ? 'secondary' : 'outline'}
            onClick={() => toggleLessonComplete(lessonKeyForProblem(activeProblem.id))}
            aria-label={isLessonComplete ? 'Mark incomplete' : 'Mark complete'}
            title={isLessonComplete ? 'Completed' : 'Mark complete'}
            className="size-8"
          >
            {isLessonComplete ? (
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Circle className="size-3.5" aria-hidden="true" />
            )}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => runCode(code, true)}
            className="h-8 gap-1.5 bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
            title="Run & Animate (Ctrl+Enter)"
          >
            <Play className="size-3.5" aria-hidden="true" />
            <span>Run</span>
          </Button>

          <Button
            type="button"
            size="icon-xs"
            variant="outline"
            onClick={() => loadProblem(activeProblem, codeMode, false)}
            aria-label="Reset code"
            title="Reset code"
            className="size-8"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Clean 2-Pane Split: Simple Editor Left | Simple Visualizer Right */}
      <div
        id="academy-main"
        className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12"
      >
        {/* LEFT PANE: Simple Code Editor */}
        <section
          aria-label="Code editor"
          className="flex min-h-0 flex-col border-b border-border bg-card lg:col-span-5 lg:border-r lg:border-b-0"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4 py-1.5 text-[11px]">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full',
                  result.error ? 'bg-rose-500' : 'bg-emerald-500',
                )}
              />
              <span className="font-mono font-medium text-foreground">script.js</span>
              {activeExecLine && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  · Line {activeExecLine}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setLiveAutoRun((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 rounded-full',
                  liveAutoRun ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                )}
              />
              <span>{liveAutoRun ? 'Live on' : 'Live off'}</span>
            </button>
          </div>

          <div className="relative flex min-h-0 flex-1 overflow-hidden bg-card font-mono text-[13px] leading-6">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 shrink-0 overflow-hidden border-r border-border bg-muted/20 py-3 pr-2 text-right text-xs leading-6 text-muted-foreground/65 select-none"
            >
              {lines.map((_, idx) => {
                const lineNum = idx + 1
                const isActiveLine = activeExecLine === lineNum
                return (
                  <div
                    key={lineNum}
                    className={cn(
                      'pr-1.5 transition-colors',
                      isActiveLine &&
                        'border-r-2 border-emerald-500 bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-300',
                    )}
                  >
                    {lineNum}
                  </div>
                )
              })}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={syncGutterScroll}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              aria-label="Data structure JavaScript code"
              className="h-full min-h-56 w-full flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-6 text-foreground outline-none selection:bg-emerald-500/20"
            />
          </div>

          {result.error && (
            <div role="alert" className="shrink-0 border-t border-border p-2.5">
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="font-mono text-xs">
                  {result.error.line ? `Line ${result.error.line}: ` : ''}
                  {result.error.message}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {showConsole && (
            <div className="flex h-36 shrink-0 flex-col border-t border-border bg-muted/25">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                <span>Console</span>
                <span className="font-mono text-[10px]">{activeLogs.length} lines</span>
              </div>
              <div className="flex-1 overflow-y-auto px-3.5 py-2 font-mono text-xs">
                {activeLogs.length === 0 ? (
                  <span className="text-muted-foreground/70">No console output yet.</span>
                ) : (
                  <ul className="space-y-1">
                    {activeLogs.map((entry, idx) => (
                      <li key={`${idx}_${entry}`} className="text-foreground">
                        <span className="mr-2 text-emerald-600 dark:text-emerald-400">&gt;</span>
                        {entry}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANE: Pure Visualizer Canvas */}
        <section
          aria-label="Data structure visualizer"
          className="relative flex min-h-0 flex-col bg-muted/20 lg:col-span-7"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-card/90 px-4 py-2 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2">
              <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                {result.steps.length > 0
                  ? `${stepIndex + 1} / ${result.steps.length}`
                  : '0 / 0'}
              </Badge>
              <span className="truncate font-mono text-xs text-foreground">
                {currentStep?.label ?? 'Write code to visualize'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', verdictDotClass(efficiency.verdict))}
              />
              <span>{efficiency.estimatedTime}</span>
              <span>·</span>
              <span>{efficiency.ops} ops</span>
            </button>
          </div>

          <ContextMenu>
            <ContextMenuTrigger className="relative min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  backgroundImage:
                    'radial-gradient(color-mix(in oklab, var(--border) 85%, transparent) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                }}
              />
              <div className="relative">
                <StructureVisualizer structures={currentStep?.structures ?? []} />
              </div>
            </ContextMenuTrigger>

            <ContextMenuContent className="w-60">
              <ContextMenuGroup>
                <ContextMenuLabel className="truncate">
                  LC #{activeProblem.lcNumber} · Visualizer
                </ContextMenuLabel>
                <ContextMenuItem
                  disabled={result.steps.length === 0}
                  onClick={() => {
                    if (!isPlaying && stepIndex >= result.steps.length - 1) {
                      setStepIndex(0)
                      setIsPlaying(result.steps.length > 1)
                    } else {
                      setIsPlaying((p) => !p)
                    }
                  }}
                >
                  {isPlaying ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                  <span>{isPlaying ? 'Pause Playback' : 'Play Execution'}</span>
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={result.steps.length === 0 || stepIndex >= result.steps.length - 1}
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex((i) => Math.min(result.steps.length - 1, i + 1))
                  }}
                >
                  <ChevronRight aria-hidden="true" />
                  <span>Step Forward</span>
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={result.steps.length === 0 || stepIndex <= 0}
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex((i) => Math.max(0, i - 1))
                  }}
                >
                  <ChevronLeft aria-hidden="true" />
                  <span>Step Back</span>
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={result.steps.length === 0}
                  onClick={() => {
                    setIsPlaying(false)
                    setStepIndex(0)
                  }}
                >
                  <RotateCcw aria-hidden="true" />
                  <span>Reset to Step 1</span>
                </ContextMenuItem>
              </ContextMenuGroup>

              <ContextMenuSeparator />

              <ContextMenuGroup>
                <ContextMenuSub>
                  <ContextMenuSubTrigger>
                    <Zap aria-hidden="true" />
                    <span>Playback Speed</span>
                  </ContextMenuSubTrigger>
                  <ContextMenuSubContent className="w-36">
                    <ContextMenuGroup>
                      <ContextMenuRadioGroup
                        value={String(speedMs)}
                        onValueChange={(value) => setSpeedMs(Number(value))}
                      >
                        {SPEED_OPTIONS.map((opt) => (
                          <ContextMenuRadioItem key={opt.label} value={String(opt.ms)}>
                            {opt.label}
                          </ContextMenuRadioItem>
                        ))}
                      </ContextMenuRadioGroup>
                    </ContextMenuGroup>
                  </ContextMenuSubContent>
                </ContextMenuSub>

                <ContextMenuItem onClick={() => setStatsOpen(true)}>
                  <Gauge aria-hidden="true" />
                  <span>Complexity Stats ({efficiency.score}/100)</span>
                </ContextMenuItem>
                <ContextMenuItem onClick={() => setBriefOpen(true)}>
                  <BookOpen aria-hidden="true" />
                  <span>Problem Brief</span>
                </ContextMenuItem>
                <ContextMenuCheckboxItem
                  checked={showConsole}
                  onCheckedChange={setShowConsole}
                >
                  Show Console Output
                </ContextMenuCheckboxItem>
                <ContextMenuCheckboxItem
                  checked={liveAutoRun}
                  onCheckedChange={setLiveAutoRun}
                >
                  Live Auto-Run
                </ContextMenuCheckboxItem>
              </ContextMenuGroup>

              <ContextMenuSeparator />

              <ContextMenuGroup>
                <ContextMenuItem
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                      void navigator.clipboard.writeText(code)
                    }
                  }}
                >
                  <Copy aria-hidden="true" />
                  <span>Copy Code</span>
                </ContextMenuItem>
              </ContextMenuGroup>
            </ContextMenuContent>
          </ContextMenu>

          {/* Minimal Step Scrubber */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-card/95 px-4 py-2 backdrop-blur">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon-xs"
                variant="outline"
                disabled={result.steps.length === 0 || stepIndex <= 0}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex((i) => Math.max(0, i - 1))
                }}
                aria-label="Previous step"
                className="size-7.5"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant={isPlaying ? 'secondary' : 'outline'}
                disabled={result.steps.length === 0}
                onClick={() => {
                  if (!isPlaying && stepIndex >= result.steps.length - 1) {
                    setStepIndex(0)
                    setIsPlaying(result.steps.length > 1)
                  } else {
                    setIsPlaying((p) => !p)
                  }
                }}
                className="h-7.5 gap-1 px-2.5 text-xs"
              >
                {isPlaying ? (
                  <Pause className="size-3" aria-hidden="true" />
                ) : (
                  <Play className="size-3" aria-hidden="true" />
                )}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="outline"
                disabled={result.steps.length === 0 || stepIndex >= result.steps.length - 1}
                onClick={() => {
                  setIsPlaying(false)
                  setStepIndex((i) => Math.min(result.steps.length - 1, i + 1))
                }}
                aria-label="Next step"
                className="size-7.5"
              >
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Button>
            </div>

            {result.steps.length > 1 && (
              <input
                type="range"
                min={0}
                max={result.steps.length - 1}
                value={stepIndex}
                onChange={(e) => {
                  setIsPlaying(false)
                  setStepIndex(Number(e.target.value))
                }}
                aria-label="Execution step timeline"
                className="h-1.5 min-w-32 flex-1 cursor-pointer accent-emerald-500"
              />
            )}

            <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/60 p-0.5">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSpeedMs(opt.ms)}
                  className={cn(
                    'rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors',
                    speedMs === opt.ms
                      ? 'bg-card font-semibold text-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* On-Demand Problem Brief Dialog */}
      <Dialog open={briefOpen} onOpenChange={setBriefOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[10px]">
                LC #{activeProblem.lcNumber}
              </Badge>
              <Badge variant="secondary" className="text-[10px]">
                {activeProblem.topic}
              </Badge>
              <Badge
                variant="outline"
                className={cn('text-[10px]', difficultyBadgeClass(activeProblem.difficulty))}
              >
                {activeProblem.difficulty}
              </Badge>
            </div>
            <DialogTitle className="pt-1 font-heading">{activeProblem.title}</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {activeProblem.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
              <Badge variant="outline">Target Time: {activeProblem.timeComplexity}</Badge>
              <Badge variant="outline">Target Space: {activeProblem.spaceComplexity}</Badge>
            </div>

            <div className="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3 font-mono text-[11px]">
              <div>
                <span className="font-semibold text-foreground">Input: </span>
                <span className="text-muted-foreground">{activeProblem.exampleInput}</span>
              </div>
              <div>
                <span className="font-semibold text-foreground">Output: </span>
                <span className="text-muted-foreground">{activeProblem.exampleOutput}</span>
              </div>
            </div>

            {activeProblem.pairedArchitectureId && activeProblem.pairedArchitectureTitle && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/20 p-3">
                <div className="min-w-0">
                  <div className="font-semibold text-foreground">
                    Paired 3D Lab: {activeProblem.pairedArchitectureTitle}
                  </div>
                  {activeProblem.pairedArchitectureWhy && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {activeProblem.pairedArchitectureWhy}
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    setBriefOpen(false)
                    createSampleAndOpen(activeProblem.pairedArchitectureId!, 'mid', 15000)
                  }}
                  className="shrink-0 gap-1"
                >
                  <Layers className="size-3" aria-hidden="true" />
                  <span>Open</span>
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setBriefOpen(false)
                loadProblem(nextProblem, codeMode, true)
              }}
              className="gap-1"
            >
              <span>Next Problem</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
            <Button type="button" onClick={() => setBriefOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* On-Demand Live Stats & Efficiency Dialog */}
      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn('font-mono text-[10.5px] font-semibold', verdictBadgeClass(efficiency.verdict))}
              >
                {efficiency.score}/100 · {efficiency.verdict}
              </Badge>
              {efficiency.autoInvokedFn && (
                <Badge variant="secondary" className="gap-1 font-mono text-[10px]">
                  <Sparkles className="size-3" aria-hidden="true" />
                  auto-ran {efficiency.autoInvokedFn}()
                </Badge>
              )}
            </div>
            <DialogTitle className="pt-1 font-heading">Live Efficiency &amp; Test Stats</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              {efficiency.summary}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                  <span>Runtime</span>
                  <Zap className="size-3 text-amber-500" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                  {efficiency.ops.toLocaleString()} ops
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  {efficiency.durationMs.toFixed(2)} ms
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                  <span>Accesses</span>
                  <Activity className="size-3 text-sky-500" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                  {efficiency.reads}R · {efficiency.writes}W
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  {efficiency.comparisons} cmp
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                  <span>Memory</span>
                  <Cpu className="size-3 text-indigo-500" aria-hidden="true" />
                </div>
                <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                  {efficiency.maxAuxItems} items
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  depth {efficiency.maxCallDepth}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-3">
                <div className="text-[10.5px] text-muted-foreground">Complexity</div>
                <div className="mt-1 font-mono text-sm font-bold text-foreground">
                  {efficiency.estimatedTime}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  Space {efficiency.estimatedSpace}
                </div>
              </div>
            </div>

            {efficiency.scalingSeries.length >= 2 && (
              <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span>Empirical Scaling (Ops vs Input Size N)</span>
                  <span className="font-mono text-muted-foreground">
                    Target: {activeProblem.timeComplexity}
                  </span>
                </div>
                <div className="flex h-16 items-end gap-3 pt-2">
                  {efficiency.scalingSeries.map((pt) => {
                    const heightPct = Math.max(16, Math.round((pt.ops / maxScaledOps) * 100))
                    return (
                      <div key={pt.n} className="flex flex-1 flex-col items-center gap-1">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {pt.ops}
                        </span>
                        <div className="flex h-8 w-full items-end">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full rounded-t bg-emerald-500/80"
                          />
                        </div>
                        <span className="font-mono text-[10px] font-medium text-foreground">
                          N={pt.n}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {efficiency.testResults.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                  <span>Test Cases ({passedCount}/{efficiency.testResults.length} passed)</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Target: {activeProblem.timeComplexity} · {activeProblem.spaceComplexity}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {efficiency.testResults.map((t) => (
                    <div
                      key={t.label}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 font-mono text-[11px]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {t.passed ? (
                          <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                        ) : (
                          <XCircle className="size-3.5 shrink-0 text-rose-500" aria-hidden="true" />
                        )}
                        <span className="truncate text-foreground">{t.label}</span>
                      </div>
                      <span className="shrink-0 text-muted-foreground">
                        {t.actual} (exp {t.expected})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {efficiency.tip && (
              <div className="rounded-xl border border-border bg-muted/30 px-3 py-2 font-mono text-[11px] text-muted-foreground">
                Tip: {efficiency.tip}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" onClick={() => setStatsOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
