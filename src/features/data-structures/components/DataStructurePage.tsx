import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearch } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Code2,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StructureVisualizer } from '@/features/data-structures/components/StructureVisualizer'
import { executeDataStructureCode } from '@/features/data-structures/lib/interpreter'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import type { DSProblem, ExecutionResult } from '@/features/data-structures/types'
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
  const [result, setResult] = useState<ExecutionResult>(() =>
    executeDataStructureCode(initialSource),
  )
  const [stepIndex, setStepIndex] = useState<number>(() => {
    const init = executeDataStructureCode(initialSource)
    return Math.max(0, init.steps.length - 1)
  })
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState<number>(600)
  const [showBrief, setShowBrief] = useState(true)

  const gutterRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const lines = useMemo(() => code.split('\n'), [code])
  const currentStep = result.steps[stepIndex] ?? null
  const activeExecLine = currentStep?.line

  const loadProblem = (problem: DSProblem, mode: CodeMode, autoPlay = true) => {
    const nextSource = mode === 'starter' ? problem.starterCode : problem.solutionCode
    setSelectedProblemId(problem.id)
    setCodeMode(mode)
    setCode(nextSource)
    const next = executeDataStructureCode(nextSource)
    setResult(next)
    setStepIndex(0)
    setIsPlaying(autoPlay && next.steps.length > 1)
  }

  const runCode = (sourceText = code, autoPlay = true) => {
    const next = executeDataStructureCode(sourceText)
    setResult(next)
    setStepIndex(0)
    setIsPlaying(autoPlay && next.steps.length > 1)
  }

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

      {/* Dedicated DS Studio Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/90 px-4 py-2.5 shadow-sm backdrop-blur md:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 flex items-center gap-2 text-xs font-semibold text-foreground">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Code2 className="size-4" />
            </span>
            <span>Code Lab</span>
          </div>

          {/* Real Problem Selector grouped by Topic */}
          <select
            aria-label="Select LeetCode problem"
            value={activeProblem.id}
            onChange={(e) => {
              const found = DS_PROBLEMS.find((p) => p.id === e.target.value)
              if (found) loadProblem(found, codeMode, true)
            }}
            className="h-7.5 max-w-68 rounded-md border border-border bg-background px-2 text-xs font-medium text-foreground outline-none focus:border-primary"
          >
            {TOPIC_GROUPS.map((topic) => (
              <optgroup key={topic} label={topic}>
                {DS_PROBLEMS.filter((p) => p.topic === topic).map((p) => (
                  <option key={p.id} value={p.id}>
                    LC #{p.lcNumber} · {p.title} ({p.difficulty})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <Link to="/samples" search={{ tab: 'problems' }}>
            <Button type="button" size="xs" variant="outline" className="h-7.5 gap-1 px-2.5 text-[11px]">
              <BookOpen className="size-3.5" />
              <span>All Problems</span>
            </Button>
          </Link>

          {/* Starter vs Solution Toggle */}
          <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => loadProblem(activeProblem, 'starter', false)}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                codeMode === 'starter'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Starter
            </button>
            <button
              type="button"
              onClick={() => loadProblem(activeProblem, 'solution', true)}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                codeMode === 'solution'
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Solution
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeProblem.pairedArchitectureId && activeProblem.pairedArchitectureTitle && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() =>
                createSampleAndOpen(activeProblem.pairedArchitectureId!, 'mid', 15000)
              }
              className="hidden h-7.5 gap-1 px-2.5 text-[11px] md:inline-flex"
              title="Open the paired System Architecture in 3D Studio"
            >
              <Layers className="size-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>System: {activeProblem.pairedArchitectureTitle}</span>
              <ArrowUpRight className="size-3" />
            </Button>
          )}
          <Button
            type="button"
            size="xs"
            variant={isLessonComplete ? 'secondary' : 'outline'}
            onClick={() => toggleLessonComplete(lessonKeyForProblem(activeProblem.id))}
            className="h-7.5 gap-1.5 px-2.5 text-[11px]"
          >
            {isLessonComplete ? (
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Circle className="size-3.5" />
            )}
            <span>{isLessonComplete ? 'Completed' : 'Mark Complete'}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => runCode(code, true)}
            className="h-7.5 gap-1.5 px-3 text-xs"
            title="Run & Animate (Ctrl+Enter)"
          >
            <Play className="size-3.5" />
            <span>Run</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => loadProblem(activeProblem, codeMode, false)}
            className="h-7.5 gap-1 px-2.5 text-xs"
            title="Reset problem code"
          >
            <RotateCcw className="size-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => loadProblem(nextProblem, codeMode, true)}
            className="hidden h-7.5 gap-1 px-2 text-xs sm:inline-flex"
            title={`Next lesson: ${nextProblem.title}`}
          >
            <span>Next Lesson</span>
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Main Split-Pane Workspace: Left Problem Brief + Code Editor | Right Visualizer */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* LEFT PANE */}
        <section
          aria-label="Data structure problem and code editor"
          className="flex min-h-0 flex-col border-b border-border bg-card/35 lg:col-span-5 lg:border-r lg:border-b-0"
        >
          {/* Collapsible Problem Brief */}
          <div className="shrink-0 border-b border-border bg-muted/20 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                  LC #{activeProblem.lcNumber}
                </Badge>
                <Badge variant="secondary" className="shrink-0 text-[10px]">
                  {activeProblem.topic}
                </Badge>
                <span className="truncate text-xs font-semibold text-foreground">
                  {activeProblem.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowBrief((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <span>{showBrief ? 'Hide brief' : 'Show brief'}</span>
                {showBrief ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
              </button>
            </div>

            {showBrief && (
              <div className="mt-2 space-y-1.5 text-[11px]">
                <p className="leading-relaxed text-muted-foreground">{activeProblem.description}</p>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                  <Badge variant="outline">{activeProblem.difficulty}</Badge>
                  <Badge variant="outline">Time: {activeProblem.timeComplexity}</Badge>
                  <Badge variant="outline">Space: {activeProblem.spaceComplexity}</Badge>
                </div>
              </div>
            )}
          </div>

          {/* Editor Subheader */}
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/35 px-3 py-1.5 text-[11px]">
            <span className="font-mono font-medium text-muted-foreground">
              script.js · Ctrl+Enter to run
            </span>
            {activeExecLine && (
              <Badge variant="outline" className="h-5 font-mono text-[10px]">
                Line {activeExecLine}
              </Badge>
            )}
          </div>

          {/* Line Numbers + Textarea */}
          <div className="relative flex min-h-0 flex-1 overflow-hidden bg-card/65 font-mono text-[13px] leading-6">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 shrink-0 overflow-hidden border-r border-border/70 bg-muted/20 py-3 pr-2 text-right text-xs leading-6 text-muted-foreground/70 select-none"
            >
              {lines.map((_, idx) => {
                const lineNum = idx + 1
                const isActiveLine = activeExecLine === lineNum
                return (
                  <div
                    key={lineNum}
                    className={cn(
                      'pr-1 transition-colors',
                      isActiveLine &&
                        'border-r-2 border-indigo-500 bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-400',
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
              className="h-full min-h-48 w-full flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-6 text-foreground outline-none selection:bg-primary/25"
            />
          </div>

          {/* API Quick Cheat Strip */}
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-border/70 bg-muted/20 px-3 py-1.5 font-mono text-[10px] text-muted-foreground">
            <span className="font-semibold text-foreground/80">DS APIs:</span>
            <span>DSArray</span>
            <span>·</span>
            <span>LinkedList</span>
            <span>·</span>
            <span>Stack</span>
            <span>·</span>
            <span>Queue</span>
            <span>·</span>
            <span>BinaryTree</span>
            <span>·</span>
            <span>Graph</span>
            <span>·</span>
            <span>HashMap</span>
          </div>

          {/* Syntax / Runtime Error Banner */}
          {result.error && (
            <div className="shrink-0 border-t border-border p-2.5">
              <Alert variant="destructive" className="py-2">
                <AlertDescription className="font-mono text-xs">
                  {result.error.line ? `Line ${result.error.line}: ` : ''}
                  {result.error.message}
                </AlertDescription>
              </Alert>
            </div>
          )}

          {/* Console Output */}
          <div className="flex h-32 shrink-0 flex-col border-t border-border bg-muted/25">
            <div className="flex items-center justify-between border-b border-border/70 px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Terminal className="size-3.5" />
                Console Output
              </span>
              <span className="font-mono text-[10px]">
                {(currentStep?.logs ?? result.logs).length} lines
              </span>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-xs">
              {(currentStep?.logs ?? result.logs).length === 0 ? (
                <span className="text-muted-foreground/60">
                  Use console.log(...) or log(...) to print values here.
                </span>
              ) : (
                <ul className="space-y-1">
                  {(currentStep?.logs ?? result.logs).map((entry, idx) => (
                    <li key={`${idx}_${entry}`} className="text-foreground/90">
                      <span className="mr-2 text-muted-foreground">&gt;</span>
                      {entry}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Visual Canvas & Step Timeline */}
        <section
          aria-label="Data structure visualizer"
          className="relative flex min-h-0 flex-col bg-muted/25 lg:col-span-7"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/80 bg-card/75 px-4 py-2.5 backdrop-blur">
            <div className="flex min-w-0 items-center gap-2">
              <Badge variant="outline" className="shrink-0 font-mono text-[10px]">
                {result.steps.length > 0
                  ? `Step ${stepIndex + 1} / ${result.steps.length}`
                  : '0 steps'}
              </Badge>
              <span className="truncate font-mono text-xs text-foreground">
                {currentStep?.label ?? 'Click Run to visualize execution'}
              </span>
            </div>

            <div className="hidden items-center gap-2.5 text-[10px] text-muted-foreground xl:flex">
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-emerald-500" /> Insert
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-amber-500" /> Compare
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-indigo-500" /> Active
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="size-2 rounded-full bg-sky-500" /> Found
              </span>
            </div>
          </div>

          <div className="relative min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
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
          </div>

          {/* Step Playback Scrubber Footer */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-card/90 px-4 py-2.5 shadow-[0_-8px_24px_-20px_var(--foreground)] backdrop-blur">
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
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={result.steps.length === 0}
                onClick={() => {
                  if (!isPlaying && stepIndex >= result.steps.length - 1) {
                    setStepIndex(0)
                    setIsPlaying(result.steps.length > 1)
                  } else {
                    setIsPlaying((p) => !p)
                  }
                }}
                className="h-7 gap-1 px-2.5 text-xs"
              >
                {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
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
              >
                <ChevronRight className="size-3.5" />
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
                className="h-1.5 min-w-32 flex-1 accent-indigo-600"
              />
            )}

            <div className="flex items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setSpeedMs(opt.ms)}
                  className={cn(
                    'rounded px-2 py-0.5 font-mono text-[10px] transition-colors',
                    speedMs === opt.ms
                      ? 'bg-secondary font-semibold text-foreground'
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
    </div>
  )
}
