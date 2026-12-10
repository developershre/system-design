import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Cpu,
  FileCode2,
  Gauge,
  Home,
  Layers,
  Menu,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  XCircle,
  Zap,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CodeHighlightLayer,
  InlineCodeText,
} from "@/features/dsa/components/CodeHighlight";
import { StructureVisualizer } from "@/features/dsa/components/StructureVisualizer";
import {
  evaluateProblemCode,
  type LiveEvaluationResult,
} from "@/features/dsa/lib/evaluator";
import { loadLeetCodeProblem } from "@/features/dsa/data/loadLeetCodeProblem";
import { LEETCODE_PROBLEMS } from "@/features/dsa/data/leetcodeProblems";
import type {
  DSProblem,
  DifficultyLevel,
  EfficiencyVerdict,
  LeetCodeProblemStatement,
} from "@/features/dsa/types";
import { lessonKeyForProblem } from "@/features/learning/curriculum";
import { useWorkspace } from "@/features/system-design/workspace/WorkspaceContext";
import { cn } from "cn";

type CodeMode = "solution" | "starter";
type CopyStatus = "idle" | "copied" | "failed";

const TOPIC_GROUPS = [
  "Arrays & Hashing",
  "Two Pointers",
  "Sliding Window",
  "Stack & Queue",
  "Binary Search",
  "Linked List",
  "Trees",
  "Graphs",
] as const;

const SPEED_OPTIONS = [
  { label: "0.5x", ms: 1100 },
  { label: "1x", ms: 600 },
  { label: "2x", ms: 260 },
] as const;

const DS_CODE_STORAGE_PREFIX = "sysdsa-code-v1:";
const PROBLEM_NAVIGATOR_PAGE_SIZE = 50;

function loadProblemCode(problemId: string, fallback: string): string {
  try {
    const saved = localStorage.getItem(`${DS_CODE_STORAGE_PREFIX}${problemId}`);
    return typeof saved === "string" ? saved : fallback;
  } catch {
    return fallback;
  }
}

function saveProblemCode(problemId: string, source: string): void {
  try {
    localStorage.setItem(`${DS_CODE_STORAGE_PREFIX}${problemId}`, source);
  } catch {
    // Keep the in-memory editor usable when storage is unavailable.
  }
}

function difficultyBadgeClass(level: DifficultyLevel): string {
  switch (level) {
    case "Easy":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "Medium":
      return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "Hard":
      return "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300";
  }
}

function verdictDotClass(verdict: EfficiencyVerdict): string {
  switch (verdict) {
    case "Optimal":
      return "bg-emerald-500";
    case "Good":
      return "bg-sky-500";
    case "Suboptimal":
      return "bg-amber-500";
    case "Error":
      return "bg-rose-500";
    case "Incomplete":
      return "bg-muted-foreground/45";
  }
}

function verdictBadgeClass(verdict: EfficiencyVerdict): string {
  switch (verdict) {
    case "Optimal":
      return "border-emerald-500/45 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "Good":
      return "border-sky-500/45 bg-sky-500/15 text-sky-700 dark:text-sky-300";
    case "Suboptimal":
      return "border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "Incomplete":
      return "border-border bg-muted text-muted-foreground";
    case "Error":
      return "border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300";
  }
}

function findProblemById(problemId: string | undefined): DSProblem | undefined {
  return LEETCODE_PROBLEMS.find((problem) => problem.id === problemId);
}

/**
 * Route component reading optional ?problem= and ?mode= search params cleanly.
 */
export function DataStructurePage() {
  const search = useSearch({ strict: false }) as {
    problem?: string;
    mode?: string;
  };
  const initialProblem = findProblemById(search.problem) ?? LEETCODE_PROBLEMS[0];
  const initialMode: CodeMode =
    search.mode === "solution" && initialProblem.solutionAvailable
      ? "solution"
      : "starter";

  return (
    <DataStructureWorkspace
      key={`${initialProblem.id}:${initialMode}`}
      initialProblem={initialProblem}
      initialMode={initialMode}
    />
  );
}

function DataStructureWorkspace({
  initialProblem,
  initialMode,
}: {
  initialProblem: DSProblem;
  initialMode: CodeMode;
}) {
  const navigate = useNavigate();
  const {
    completedLessonIds,
    toggleLessonComplete,
    markLessonComplete,
    createSampleAndOpen,
  } = useWorkspace();

  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    initialProblem.id,
  );
  const [codeMode, setCodeMode] = useState<CodeMode>(initialMode);
  const [problemSearch, setProblemSearch] = useState("");
  const [isProblemSheetOpen, setIsProblemSheetOpen] = useState(false);
  const [isProblemSidebarCollapsed, setIsProblemSidebarCollapsed] =
    useState(false);
  const activeProblemIdx = useMemo(() => {
    const foundIdx = LEETCODE_PROBLEMS.findIndex((p) => p.id === selectedProblemId);
    return foundIdx >= 0 ? foundIdx : 0;
  }, [selectedProblemId]);
  const activeProblem = useMemo(
    () => findProblemById(selectedProblemId) ?? LEETCODE_PROBLEMS[activeProblemIdx],
    [selectedProblemId, activeProblemIdx],
  );
  const previousProblem =
    LEETCODE_PROBLEMS[
      (activeProblemIdx - 1 + LEETCODE_PROBLEMS.length) % LEETCODE_PROBLEMS.length
    ];
  const nextProblem = LEETCODE_PROBLEMS[(activeProblemIdx + 1) % LEETCODE_PROBLEMS.length];
  const isLessonComplete = completedLessonIds.includes(
    lessonKeyForProblem(activeProblem.id),
  );

  const initialSource = loadProblemCode(
    initialProblem.id,
    initialMode === "starter"
      ? initialProblem.starterCode
      : initialProblem.solutionCode,
  );
  const initialArguments = JSON.stringify(
    initialProblem.testCases?.[0]?.args ?? [[]],
  );
  const [runArguments, setRunArguments] = useState(initialArguments);
  const [loadedStatements, setLoadedStatements] = useState<
    Record<string, LeetCodeProblemStatement>
  >({});
  const [statementErrors, setStatementErrors] = useState<Record<string, string>>({});
  const [code, setCode] = useState<string>(initialSource);
  const [evaluation, setEvaluation] = useState<LiveEvaluationResult>(() =>
    evaluateProblemCode(initialSource, initialProblem, {
      inputArgsJson: initialArguments,
    }),
  );
  const [stepIndex, setStepIndex] = useState<number>(() =>
    Math.max(0, evaluation.execution.steps.length - 1),
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [liveAutoRun, setLiveAutoRun] = useState(true);
  const [speedMs, setSpeedMs] = useState<number>(600);
  const [wordWrap, setWordWrap] = useState(false);
  const [copyStatus, setCopyStatus] = useState<CopyStatus>("idle");
  const [cursorLine, setCursorLine] = useState(1);

  const [showConsole, setShowConsole] = useState(false);
  const [isEditorMenuOpen, setIsEditorMenuOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [editorWidth, setEditorWidth] = useState(44);

  const problemStatement = loadedStatements[activeProblem.id];
  const problemStatementError = statementErrors[activeProblem.id];
  const isProblemStatementLoading =
    activeProblem.statementAvailable &&
    Boolean(activeProblem.slug) &&
    !problemStatement &&
    !problemStatementError;

  useEffect(() => {
    if (
      !activeProblem.statementAvailable ||
      !activeProblem.slug ||
      loadedStatements[activeProblem.id] ||
      statementErrors[activeProblem.id]
    ) {
      return;
    }

    let cancelled = false;
    const problemId = activeProblem.id;
    void loadLeetCodeProblem({
      frontendId: activeProblem.lcNumber,
      slug: activeProblem.slug,
      title: activeProblem.title,
      difficulty: activeProblem.difficulty,
      topics: activeProblem.topics ?? [],
      url: activeProblem.externalUrl ?? "",
    })
      .then((statement) => {
        if (!cancelled) {
          setLoadedStatements((current) => ({
            ...current,
            [problemId]: statement,
          }));
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setStatementErrors((current) => ({
            ...current,
            [problemId]:
              error instanceof Error ? error.message : String(error),
          }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeProblem,
    loadedStatements,
    statementErrors,
  ]);

  const workspaceSplitRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const lastEvaluatedKeyRef = useRef<string>(
    `${initialProblem.id}::${initialSource}::${initialArguments}`,
  );

  const result = evaluation.execution;
  const efficiency = evaluation.efficiency;
  const lines = useMemo(() => code.split("\n"), [code]);
  const currentStep = result.steps[stepIndex] ?? null;
  const activeExecLine = currentStep?.line;
  const activeLogs = currentStep?.logs ?? result.logs;
  const maxScaledOps = Math.max(
    1,
    ...efficiency.scalingSeries.map((s) => s.ops),
  );
  const passedCount = efficiency.testResults.filter((t) => t.passed).length;
  const problemConstraints = problemStatement?.constraints ?? [];
  const problemHints = activeProblem.hints ?? [];

  const loadProblem = (
    problem: DSProblem,
    mode: CodeMode,
    autoPlay = true,
    preserveSavedCode = true,
  ) => {
    const fallbackSource =
      mode === "starter" ? problem.starterCode : problem.solutionCode;
    const nextSource = preserveSavedCode
      ? loadProblemCode(problem.id, fallbackSource)
      : fallbackSource;
    const nextArguments = JSON.stringify(problem.testCases?.[0]?.args ?? [[]]);
    lastEvaluatedKeyRef.current = `${problem.id}::${nextSource}::${nextArguments}`;
    setSelectedProblemId(problem.id);
    setCodeMode(mode);
    setCode(nextSource);
    setRunArguments(nextArguments);
    setCursorLine(1);
    setCopyStatus("idle");
    const next = evaluateProblemCode(nextSource, problem, {
      inputArgsJson: nextArguments,
    });
    setEvaluation(next);
    setStepIndex(0);
    setIsPlaying(autoPlay && next.execution.steps.length > 1);
  };

  const runCode = (sourceText = code, autoPlay = true) => {
    lastEvaluatedKeyRef.current = `${activeProblem.id}::${sourceText}::${runArguments}`;
    const next = evaluateProblemCode(sourceText, activeProblem, {
      inputArgsJson: runArguments,
    });
    setEvaluation(next);
    setStepIndex(0);
    setIsPlaying(autoPlay && next.execution.steps.length > 1);
  };

  // Live debounced execution as the user writes code
  useEffect(() => {
    if (!liveAutoRun) return;
    const key = `${activeProblem.id}::${code}::${runArguments}`;
    if (key === lastEvaluatedKeyRef.current) return;

    const timer = window.setTimeout(() => {
      lastEvaluatedKeyRef.current = key;
      const next = evaluateProblemCode(code, activeProblem, {
        inputArgsJson: runArguments,
      });
      setEvaluation(next);
      setIsPlaying(false);
      setStepIndex(Math.max(0, next.execution.steps.length - 1));
    }, 240);

    return () => window.clearTimeout(timer);
  }, [code, activeProblem, liveAutoRun, runArguments]);

  useEffect(() => {
    saveProblemCode(activeProblem.id, code);
  }, [activeProblem.id, code]);

  useEffect(() => {
    const tests = evaluation.efficiency.testResults;
    if (
      tests.length > 0 &&
      tests.every((test) => test.passed) &&
      !isLessonComplete
    ) {
      markLessonComplete(lessonKeyForProblem(activeProblem.id));
    }
  }, [
    activeProblem.id,
    evaluation.efficiency.testResults,
    isLessonComplete,
    markLessonComplete,
  ]);

  useEffect(() => {
    if (!isPlaying || result.steps.length <= 1) return;
    if (stepIndex >= result.steps.length - 1) return;
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = Math.min(result.steps.length - 1, prev + 1);
        if (next >= result.steps.length - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIndex, result.steps.length, speedMs]);

  const syncEditorScroll = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = textarea.scrollTop;
    }
    if (highlightRef.current) {
      highlightRef.current.scrollTop = textarea.scrollTop;
      highlightRef.current.scrollLeft = textarea.scrollLeft;
    }
  };

  const syncCursorLine = (value?: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const text = value ?? textarea.value;
    const caret = textarea.selectionStart ?? 0;
    let line = 1;
    for (let i = 0; i < caret && i < text.length; i++) {
      if (text.charCodeAt(i) === 10) line += 1;
    }
    setCursorLine((prev) => (prev === line ? prev : line));
  };

  // Jump back to the top whenever a different problem / code version is loaded.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.scrollTop = 0;
    textarea.scrollLeft = 0;
    syncEditorScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProblemIdx, codeMode]);

  // The highlight layer scrolls independently of the textarea, so re-anchor it
  // whenever the buffer or wrap mode changes.
  useLayoutEffect(() => {
    syncEditorScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, wordWrap]);

  // Follow the playhead while the visualizer steps through execution.
  useEffect(() => {
    if (!isPlaying || !activeExecLine || wordWrap) return;
    const textarea = textareaRef.current;
    if (!textarea) return;
    const lineHeight = 24;
    const top = (activeExecLine - 1) * lineHeight;
    const bottom = top + lineHeight;
    const viewTop = textarea.scrollTop;
    const viewBottom = viewTop + textarea.clientHeight;
    if (top < viewTop || bottom > viewBottom) {
      textarea.scrollTop = Math.max(
        0,
        top - textarea.clientHeight / 2 + lineHeight / 2,
      );
      syncEditorScroll();
    }
  }, [isPlaying, activeExecLine, wordWrap]);

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      runCode(code, true);
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextCode = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCode(nextCode);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
        syncCursorLine(nextCode);
      });
    }
  };

  const handleCopyCode = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setCopyStatus("failed");
      return;
    }

    void navigator.clipboard.writeText(code).then(
      () => setCopyStatus("copied"),
      () => setCopyStatus("failed"),
    );
  };

  const handleChooseProblem = (problem: DSProblem) => {
    if (problem.id !== selectedProblemId) {
      loadProblem(problem, codeMode, true);
    }
    setIsProblemSheetOpen(false);
  };

  const handleSplitPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const workspace = workspaceSplitRef.current;
    if (!workspace) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const updateWidth = (clientX: number) => {
      const rect = workspace.getBoundingClientRect();
      const nextWidth = ((clientX - rect.left) / rect.width) * 100;
      setEditorWidth(Math.min(58, Math.max(34, nextWidth)));
    };
    updateWidth(event.clientX);

    const handlePointerMove = (moveEvent: PointerEvent) =>
      updateWidth(moveEvent.clientX);
    const handlePointerUp = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground md:flex-row">
      <a
        href="#academy-main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:text-foreground"
      >
        Skip to editor
      </a>
      <aside
        className={cn(
          "hidden min-h-0 shrink-0 border-r border-border bg-card transition-[width] duration-200 motion-reduce:transition-none md:flex",
          isProblemSidebarCollapsed ? "w-14" : "w-72",
        )}
      >
        <ProblemNavigator
          selectedProblemId={selectedProblemId}
          search={problemSearch}
          onSearchChange={setProblemSearch}
          onSelect={handleChooseProblem}
          onGoHome={() => void navigate({ to: "/" })}
          collapsed={isProblemSidebarCollapsed}
          onToggleCollapsed={() =>
            setIsProblemSidebarCollapsed((collapsed) => !collapsed)
          }
        />
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Workspace Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2 md:px-5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Sheet
              open={isProblemSheetOpen}
              onOpenChange={setIsProblemSheetOpen}
            >
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="max-w-56 gap-2 md:hidden"
                  />
                }
              >
                <Menu className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Problems</span>
                <Badge
                  variant="secondary"
                  className="ml-auto font-mono text-[10px]"
                >
                  {activeProblem.displayCode ?? `LC #${activeProblem.lcNumber}`}
                </Badge>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[min(88vw,20rem)] gap-0 p-0"
              >
                <SheetHeader className="sr-only">
                  <SheetTitle>Choose a problem</SheetTitle>
                </SheetHeader>
                <ProblemNavigator
                  selectedProblemId={selectedProblemId}
                  search={problemSearch}
                  onSearchChange={setProblemSearch}
                  onSelect={handleChooseProblem}
                  onGoHome={() => void navigate({ to: "/" })}
                />
              </SheetContent>
            </Sheet>

            <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
              <Badge
                variant="outline"
                className="shrink-0 font-mono text-[10px]"
              >
                {activeProblem.displayCode ?? `LC #${activeProblem.lcNumber}`}
              </Badge>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {activeProblem.title}
                </p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {activeProblem.topic}
                </p>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "hidden shrink-0 text-[10px] lg:inline-flex",
                  difficultyBadgeClass(activeProblem.difficulty),
                )}
              >
                {activeProblem.difficulty}
              </Badge>
            </div>

            {activeProblem.solutionAvailable && (
              <ToggleGroup
                aria-label="Code version"
                value={[codeMode]}
                onValueChange={(values) => {
                  const nextMode = values[values.length - 1] as
                    CodeMode | undefined;
                  if (nextMode)
                    loadProblem(
                      activeProblem,
                      nextMode,
                      nextMode === "solution",
                      false,
                    );
                }}
                variant="outline"
                size="sm"
                spacing={0}
                className="bg-muted/50 p-0.5"
              >
                <ToggleGroupItem
                  value="starter"
                  className="h-7 px-2.5 text-[11px]"
                >
                  Starter
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="solution"
                  className="h-7 px-2.5 text-[11px]"
                >
                  Solution
                </ToggleGroupItem>
              </ToggleGroup>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeProblem.statementAvailable && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  onClick={() =>
                    loadProblem(previousProblem, codeMode, true)
                  }
                  aria-label="Previous problem"
                  title={previousProblem.title}
                  className="size-8"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  onClick={() => loadProblem(nextProblem, codeMode, true)}
                  aria-label="Next problem"
                  title={nextProblem.title}
                  className="size-8"
                >
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}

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
                className={cn(
                  "size-2 rounded-full",
                  verdictDotClass(efficiency.verdict),
                )}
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
              variant={showConsole ? "secondary" : "outline"}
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
              variant={isLessonComplete ? "secondary" : "outline"}
              onClick={() =>
                toggleLessonComplete(lessonKeyForProblem(activeProblem.id))
              }
              aria-label={
                isLessonComplete ? "Mark incomplete" : "Mark complete"
              }
              title={isLessonComplete ? "Completed" : "Mark complete"}
              className="size-8"
            >
              {isLessonComplete ? (
                <CheckCircle2
                  className="size-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <Circle className="size-3.5" aria-hidden="true" />
              )}
            </Button>

            {activeProblem.solutionAvailable && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  loadProblem(activeProblem, "solution", true, false)
                }
                className="h-8 gap-1.5 px-2.5 text-xs"
                title="Load the optimal solution"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">Load Optimal</span>
                <span className="2xl:hidden">Optimal</span>
              </Button>
            )}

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
              onClick={() =>
                loadProblem(activeProblem, codeMode, false, false)
              }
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
          ref={workspaceSplitRef}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto p-0 lg:flex-row lg:overflow-hidden"
          style={
            { "--editor-width": `${editorWidth}%` } as React.CSSProperties
          }
        >
          {/* LEFT PANE: Code Editor */}
          <Card
            role="region"
            aria-label="Code editor"
            className="code-editor h-[55dvh] w-full min-h-[18rem] min-w-0 shrink-0 flex-col gap-0 rounded-none! border-x-0 border-y-0 bg-card shadow-none py-0 lg:h-full lg:w-[var(--editor-width)] lg:min-h-0 lg:border-r"
          >
            <CardHeader className="flex min-w-0 shrink-0 flex-row items-center justify-between gap-4 rounded-none! border-b border-border bg-muted/30 px-4 py-3 pb-3! md:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
                  <FileCode2 className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <CardTitle className="truncate font-mono text-xs font-semibold">
                      {codeMode === "starter" ? "starter.js" : "solution.js"}
                    </CardTitle>
                    {activeExecLine && (
                      <Badge
                        variant="outline"
                        className="h-5 px-1.5 font-mono text-[9px]"
                      >
                        Line {activeExecLine}
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="mt-0.5 truncate text-[10px]">
                    JavaScript · {activeProblem.functionName ?? "script"}{" "}
                    · {lines.length} lines · {code.length} characters
                  </CardDescription>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Badge
                  variant={liveAutoRun ? "secondary" : "outline"}
                  className="hidden h-6 gap-1.5 px-2 font-mono text-[9px] sm:inline-flex"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      liveAutoRun ? "bg-emerald-500" : "bg-muted-foreground/40",
                    )}
                  />
                  {liveAutoRun ? "Live" : "Manual"}
                </Badge>
                <DropdownMenu
                  open={isEditorMenuOpen}
                  onOpenChange={(open) => setIsEditorMenuOpen(open)}
                >
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Editor menu"
                        className="size-8"
                      />
                    }
                  >
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Editor actions</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => {
                          runCode(code, true);
                          setIsEditorMenuOpen(false);
                        }}
                      >
                        <Play aria-hidden="true" />
                        Run code
                        <DropdownMenuShortcut>Ctrl+Enter</DropdownMenuShortcut>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          handleCopyCode();
                          setIsEditorMenuOpen(false);
                        }}
                      >
                        <Copy aria-hidden="true" />
                        Copy code
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          loadProblem(activeProblem, codeMode, false, false);
                          setIsEditorMenuOpen(false);
                        }}
                      >
                        <RotateCcw aria-hidden="true" />
                        Reset editor
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                      checked={liveAutoRun}
                      onCheckedChange={setLiveAutoRun}
                    >
                      Run as you type
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={wordWrap}
                      onCheckedChange={setWordWrap}
                    >
                      Wrap lines (hide line numbers)
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                      checked={showConsole}
                      onCheckedChange={setShowConsole}
                    >
                      Show console
                    </DropdownMenuCheckboxItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>

            {activeProblem.functionName && (
              <div className="shrink-0 space-y-1.5 border-b border-border bg-muted/15 px-3 py-2.5">
                <label
                  htmlFor="function-arguments"
                  className="flex items-center justify-between gap-2 text-[10px] font-medium text-foreground"
                >
                  <span>Run input · JSON arguments</span>
                  <span className="font-mono text-muted-foreground">
                    {activeProblem.functionName}(...)
                  </span>
                </label>
                <Input
                  id="function-arguments"
                  aria-describedby="function-arguments-help"
                  value={runArguments}
                  onChange={(event) => setRunArguments(event.target.value)}
                  spellCheck={false}
                  className="h-9 border-border/80 bg-background font-mono text-[11px]"
                  placeholder="[[]]"
                />
                <p
                  id="function-arguments-help"
                  className="text-[10px] text-muted-foreground"
                >
                  Enter a JSON array of function arguments. Runs are visualized locally; compare results with the examples.
                </p>
              </div>
            )}

            <CardContent className="relative flex min-h-0 min-w-0 flex-1 p-0">
              <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden bg-card font-mono text-[13px] leading-6">
                {!wordWrap && (
                  <div
                    ref={gutterRef}
                    aria-hidden="true"
                    className="w-11 shrink-0 overflow-hidden border-r border-border bg-muted/20 py-3 pr-2 text-right text-xs leading-6 text-muted-foreground/65 select-none"
                  >
                    {lines.map((_, idx) => {
                      const lineNum = idx + 1;
                      const isActiveLine = activeExecLine === lineNum;
                      const isCursorLine = cursorLine === lineNum;
                      return (
                        <div
                          key={lineNum}
                          className={cn(
                            "pr-1.5 transition-colors",
                            isCursorLine &&
                              !isActiveLine &&
                              "text-foreground/80",
                            isActiveLine &&
                              "border-r-2 border-emerald-500 bg-emerald-500/12 font-semibold text-emerald-700 dark:text-emerald-300",
                          )}
                        >
                          {lineNum}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="relative min-w-0 flex-1 overflow-hidden">
                  <CodeHighlightLayer
                    layerRef={highlightRef}
                    code={code}
                    wordWrap={wordWrap}
                    activeLine={activeExecLine}
                    cursorLine={cursorLine}
                  />

                  <Textarea
                    ref={textareaRef}
                    value={code}
                    onChange={(e) => {
                      setCopyStatus("idle");
                      setCode(e.target.value);
                      syncCursorLine(e.target.value);
                    }}
                    onSelect={() => syncCursorLine()}
                    onClick={() => syncCursorLine()}
                    onKeyUp={() => syncCursorLine()}
                    onScroll={syncEditorScroll}
                    onKeyDown={handleEditorKeyDown}
                    spellCheck={false}
                    wrap={wordWrap ? "soft" : "off"}
                    aria-label="Data structure JavaScript code"
                    className="field-sizing-fixed h-full min-h-0 min-w-0 w-full flex-1 resize-none rounded-none border-0 bg-transparent px-3 py-3 font-mono text-[13px] leading-6 text-transparent caret-foreground shadow-none outline-none selection:bg-emerald-500/20 focus-visible:border-0 focus-visible:ring-0 md:text-[13px] dark:bg-transparent"
                  />
                </div>
              </div>
            </CardContent>

            {result.error && (
              <div
                role="alert"
                className="shrink-0 border-t border-border p-2.5"
              >
                <Alert variant="destructive" className="py-2">
                  <AlertDescription className="font-mono text-xs">
                    {result.error.line ? `Line ${result.error.line}: ` : ""}
                    {result.error.message}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {showConsole && (
              <div className="flex h-36 shrink-0 flex-col border-t border-border bg-muted/25">
                <div className="flex items-center justify-between border-b border-border px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground">
                  <span>Console</span>
                  <span className="font-mono text-[10px]">
                    {activeLogs.length} lines
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto px-3.5 py-2 font-mono text-xs">
                  {activeLogs.length === 0 ? (
                    <span className="text-muted-foreground/70">
                      No console output yet.
                    </span>
                  ) : (
                    <ul className="space-y-1">
                      {activeLogs.map((entry, idx) => (
                        <li key={`${idx}_${entry}`} className="text-foreground">
                          <span className="mr-2 text-emerald-600 dark:text-emerald-400">
                            &gt;
                          </span>
                          <InlineCodeText text={entry} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
            <CardFooter className="flex min-h-10 shrink-0 justify-between rounded-none! border-t border-border bg-muted/20 px-4 py-2 text-[10px] text-muted-foreground md:px-5">
              <span className="font-mono">Sandboxed JavaScript subset</span>
              <span className="flex items-center gap-3 font-mono">
                {copyStatus !== "idle" && (
                  <span
                    role="status"
                    className={
                      copyStatus === "failed"
                        ? "text-destructive"
                        : "text-emerald-600 dark:text-emerald-400"
                    }
                  >
                    {copyStatus === "copied" ? "Copied" : "Copy failed"}
                  </span>
                )}
                <span>{lines.length} lines</span>
                <span>{wordWrap ? "Wrap on" : "Wrap off"}</span>
              </span>
            </CardFooter>
          </Card>

          <div
            role="separator"
            aria-label="Resize editor and visualizer"
            aria-orientation="vertical"
            tabIndex={0}
            onPointerDown={handleSplitPointerDown}
            onDoubleClick={() => setEditorWidth(44)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                setEditorWidth((width) => Math.max(34, width - 2));
              }
              if (event.key === "ArrowRight") {
                event.preventDefault();
                setEditorWidth((width) => Math.min(58, width + 2));
              }
            }}
            className="hidden w-1 shrink-0 cursor-col-resize items-center justify-center border-x border-border bg-muted/40 outline-none hover:bg-emerald-500/20 focus-visible:bg-emerald-500/30 lg:flex"
          >
            <span className="h-10 w-0.5 rounded-full bg-border" />
          </div>

          {/* RIGHT PANE: Visualizer Canvas */}
          <Card
            role="region"
            aria-label="Data structure visualizer"
            className="relative h-[55dvh] w-full min-h-[24rem] min-w-0 shrink-0 flex-col gap-0 rounded-none border-0 bg-muted/20 shadow-none py-0 lg:h-full lg:min-h-0 lg:flex-1"
          >
            <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-3 rounded-none! border-b border-border bg-card/90 px-5 py-3 pb-3! backdrop-blur">
              <div className="flex min-w-0 items-center gap-2">
                <Badge
                  variant="outline"
                  className="shrink-0 font-mono text-[10px]"
                >
                  {result.steps.length > 0
                    ? `${stepIndex + 1} / ${result.steps.length}`
                    : "0 / 0"}
                </Badge>
                <span className="truncate font-mono text-xs text-foreground">
                  {currentStep?.label ?? "Write code to visualize"}
                </span>
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setStatsOpen(true)}
                className="h-7 shrink-0 gap-1.5 px-2 font-mono text-[10.5px] text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full",
                    verdictDotClass(efficiency.verdict),
                  )}
                />
                <span>{efficiency.estimatedTime}</span>
                <span>·</span>
                <span>{efficiency.ops} ops</span>
              </Button>
            </CardHeader>

            <ContextMenu>
              <ContextMenuTrigger className="relative min-h-0 flex-1 overflow-y-auto rounded-none!">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-45"
                  style={{
                    backgroundImage:
                      "radial-gradient(color-mix(in oklab, var(--border) 85%, transparent) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                  }}
                />
                <div className="relative h-full min-h-0">
                  <StructureVisualizer
                    structures={currentStep?.structures ?? []}
                  />
                </div>
              </ContextMenuTrigger>

              <ContextMenuContent className="w-60">
                <ContextMenuGroup>
                  <ContextMenuLabel className="truncate">
                    {activeProblem.displayCode ?? `LC #${activeProblem.lcNumber}`} · Visualizer
                  </ContextMenuLabel>
                  <ContextMenuItem
                    disabled={result.steps.length === 0}
                    onClick={() => {
                      if (!isPlaying && stepIndex >= result.steps.length - 1) {
                        setStepIndex(0);
                        setIsPlaying(result.steps.length > 1);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                  >
                    {isPlaying ? (
                      <Pause aria-hidden="true" />
                    ) : (
                      <Play aria-hidden="true" />
                    )}
                    <span>
                      {isPlaying ? "Pause Playback" : "Play Execution"}
                    </span>
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={
                      result.steps.length === 0 ||
                      stepIndex >= result.steps.length - 1
                    }
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) =>
                        Math.min(result.steps.length - 1, i + 1),
                      );
                    }}
                  >
                    <ChevronRight aria-hidden="true" />
                    <span>Step Forward</span>
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={result.steps.length === 0 || stepIndex <= 0}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((i) => Math.max(0, i - 1));
                    }}
                  >
                    <ChevronLeft aria-hidden="true" />
                    <span>Step Back</span>
                  </ContextMenuItem>
                  <ContextMenuItem
                    disabled={result.steps.length === 0}
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(0);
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
                            <ContextMenuRadioItem
                              key={opt.label}
                              value={String(opt.ms)}
                            >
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
                  <ContextMenuItem onClick={handleCopyCode}>
                    <Copy aria-hidden="true" />
                    <span>Copy Code</span>
                  </ContextMenuItem>
                </ContextMenuGroup>
              </ContextMenuContent>
            </ContextMenu>

            {/* Minimal Step Scrubber */}
            <CardFooter className="flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-none border-t border-border bg-card/95 px-5 py-3 backdrop-blur">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  disabled={result.steps.length === 0 || stepIndex <= 0}
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((i) => Math.max(0, i - 1));
                  }}
                  aria-label="Previous step"
                  className="size-7.5"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant={isPlaying ? "secondary" : "outline"}
                  disabled={result.steps.length === 0}
                  onClick={() => {
                    if (!isPlaying && stepIndex >= result.steps.length - 1) {
                      setStepIndex(0);
                      setIsPlaying(result.steps.length > 1);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  className="h-7.5 gap-1 px-2.5 text-xs"
                >
                  {isPlaying ? (
                    <Pause className="size-3" aria-hidden="true" />
                  ) : (
                    <Play className="size-3" aria-hidden="true" />
                  )}
                  <span>{isPlaying ? "Pause" : "Play"}</span>
                </Button>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="outline"
                  disabled={
                    result.steps.length === 0 ||
                    stepIndex >= result.steps.length - 1
                  }
                  onClick={() => {
                    setIsPlaying(false);
                    setStepIndex((i) =>
                      Math.min(result.steps.length - 1, i + 1),
                    );
                  }}
                  aria-label="Next step"
                  className="size-7.5"
                >
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>

              {result.steps.length > 1 && (
                <Slider
                  min={0}
                  max={result.steps.length - 1}
                  value={[stepIndex]}
                  onValueChange={(values) => {
                    setIsPlaying(false);
                    setStepIndex(
                      typeof values === "number" ? values : (values[0] ?? 0),
                    );
                  }}
                  aria-label="Execution step timeline"
                  className="min-w-32 flex-1 px-2"
                />
              )}

              <ToggleGroup
                aria-label="Playback speed"
                value={[String(speedMs)]}
                onValueChange={(values) => {
                  const nextSpeed = Number(values[values.length - 1]);
                  if (SPEED_OPTIONS.some((option) => option.ms === nextSpeed)) {
                    setSpeedMs(nextSpeed);
                  }
                }}
                variant="outline"
                size="sm"
                spacing={0}
                className="bg-muted/50 p-0.5"
              >
                {SPEED_OPTIONS.map((opt) => (
                  <ToggleGroupItem
                    key={opt.label}
                    value={String(opt.ms)}
                    className="h-7 px-2 font-mono text-[10.5px]"
                  >
                    {opt.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </CardFooter>
          </Card>
        </div>

        {/* On-Demand Problem Brief Dialog */}
        <Dialog open={briefOpen} onOpenChange={setBriefOpen}>
          <DialogContent className="max-h-[min(90dvh,48rem)] gap-5 overflow-y-auto border border-border/80 bg-background/95 p-4 shadow-2xl backdrop-blur-sm sm:max-w-xl sm:p-6">
            <DialogHeader className="gap-2.5 pr-8">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="rounded-full font-mono text-[10px]">
                  {activeProblem.displayCode ?? `LC #${activeProblem.lcNumber}`}
                </Badge>
                <Badge variant="secondary" className="rounded-full text-[10px]">
                  {activeProblem.topic}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full text-[10px]",
                    difficultyBadgeClass(activeProblem.difficulty),
                  )}
                >
                  {activeProblem.difficulty}
                </Badge>
              </div>
              <DialogTitle className="pt-0.5 font-heading text-lg tracking-tight sm:text-xl">
                {activeProblem.title}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed sm:text-[13px]">
                Full problem statement, examples, and constraints from the local LeetCode dataset.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 text-xs">
              {!activeProblem.statementAvailable ? (
                <Card
                  size="sm"
                  className="gap-3 rounded-xl border-primary/15 bg-gradient-to-br from-primary/[0.06] to-muted/15 p-4 shadow-none sm:p-5"
                >
                  <CardContent className="space-y-3 p-0">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      This Code Lab runs your JavaScript subset locally and visualizes supported structures. It does not include a grader for this catalog item.
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(activeProblem.topics ?? []).map((topic) => (
                        <Badge key={topic} variant="secondary" className="text-[10px]">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                    {activeProblem.externalUrl && (
                      <a
                        href={activeProblem.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        Open official problem
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </a>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <>
                  {problemStatementError ? (
                    <Alert variant="destructive">
                      <AlertDescription className="flex flex-col gap-2">
                        <span>{problemStatementError}</span>
                        {activeProblem.externalUrl && (
                          <a
                            href={activeProblem.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium underline"
                          >
                            Open the official problem
                          </a>
                        )}
                      </AlertDescription>
                    </Alert>
                  ) : problemStatement ? (
                    <Card size="sm" className="rounded-xl border-border/70 bg-muted/20 p-4 shadow-none">
                      <CardContent className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                        {problemStatement.description || "No statement text is available in the local dataset."}
                      </CardContent>
                    </Card>
                  ) : isProblemStatementLoading ? (
                    <p role="status" className="text-xs text-muted-foreground">
                      Loading problem statement…
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No local statement is available. Use the official problem link below.
                    </p>
                  )}

                  <Alert>
                    <AlertDescription>
                      Runs locally in the visualization sandbox. It does not submit code to LeetCode or grade hidden test cases.
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
                      <Gauge className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">Target time</div>
                        <div className="truncate font-mono text-[11px] font-semibold text-foreground">{activeProblem.timeComplexity}</div>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border/70 bg-muted/30 px-3 py-2.5">
                      <Cpu className="size-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">Target space</div>
                        <div className="truncate font-mono text-[11px] font-semibold text-foreground">{activeProblem.spaceComplexity}</div>
                      </div>
                    </div>
                  </div>

                  {problemStatement?.examples.map((example) => (
                    <Card
                      key={example.example_num}
                      size="sm"
                      className="gap-0 rounded-xl border-border/70 bg-muted/20 p-3.5 shadow-none sm:p-4"
                    >
                      <CardContent className="space-y-2 p-0">
                        <h3 className="text-xs font-semibold text-foreground">
                          Example {example.example_num}
                        </h3>
                        <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-muted-foreground">
                          {example.example_text}
                        </pre>
                      </CardContent>
                    </Card>
                  ))}

                  {activeProblem.testCases && activeProblem.testCases.length > 0 && (
                    <details className="group rounded-xl border border-border/70 bg-card">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-xs font-semibold text-foreground marker:hidden [&::-webkit-details-marker]:hidden sm:px-4">
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          Validation cases
                        </span>
                        <span className="flex items-center gap-2">
                          <Badge variant="secondary" className="font-mono text-[9px]">
                            {activeProblem.testCases.length} tests
                          </Badge>
                          <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                        </span>
                      </summary>
                      <div className="space-y-2 border-t border-border/70 p-3 sm:p-3.5">
                        {activeProblem.testCases.map((testCase, index) => (
                          <div key={`${testCase.label}-${index}`} className="grid gap-1.5 rounded-lg bg-muted/35 p-2.5 text-[10px] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                            <span className="font-medium text-foreground">{testCase.label}</span>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-muted-foreground">
                              <span>args: {JSON.stringify(testCase.args)}</span>
                              <span className="text-emerald-700 dark:text-emerald-300">
                                expected: {JSON.stringify(testCase.expected)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}

                  {problemStatement && problemConstraints.length > 0 && (
                    <Card
                      size="sm"
                      className="gap-3 rounded-xl border-border/70 bg-gradient-to-br from-sky-500/[0.045] to-card p-4 shadow-none sm:p-5"
                    >
                      <CardContent className="p-0">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                          </span>
                          <CardTitle className="text-xs font-semibold">Constraints</CardTitle>
                        </div>
                        <ul className="mt-3 space-y-2.5 text-[11px] leading-relaxed text-muted-foreground">
                          {problemConstraints.map((constraint, index) => (
                            <li key={`${index}-${constraint}`} className="flex gap-2">
                              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-sky-500/70" aria-hidden="true" />
                              <span>{constraint}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {problemHints.length > 0 && (
                    <Card
                      size="sm"
                      className="gap-3 rounded-xl border-border/70 bg-gradient-to-br from-violet-500/[0.045] to-card p-4 shadow-none sm:p-5"
                    >
                      <CardContent className="p-0">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                            <Sparkles className="size-3.5" aria-hidden="true" />
                          </span>
                          <CardTitle className="text-xs font-semibold">Progressive hints</CardTitle>
                        </div>
                        <div className="mt-3 space-y-2">
                          {problemHints.map((hint, index) => (
                            <details
                              key={hint}
                              className="group rounded-xl border border-border/70 bg-background/70 transition-colors open:border-violet-500/30 open:bg-violet-500/[0.035]"
                            >
                              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-[11px] font-medium text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
                                <span className="flex items-center gap-2">
                                  <span className="font-mono text-[9px] text-muted-foreground">0{index + 1}</span>
                                  Hint {index + 1}
                                </span>
                                <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                              </summary>
                              <p className="border-t border-border/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
                                {hint}
                              </p>
                            </details>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <a
                    href={activeProblem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Open official LeetCode page
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                </>
              )}

              {activeProblem.pairedArchitectureId &&
                activeProblem.pairedArchitectureTitle && (
                  <Card
                    size="sm"
                    className="gap-3 rounded-xl border-border/70 bg-gradient-to-br from-amber-500/[0.06] to-muted/15 p-4 shadow-none sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
                  >
                    <CardContent className="flex min-w-0 items-start gap-3 p-0">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Layers className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">Paired 3D Lab</div>
                        <CardTitle className="mt-0.5 text-xs font-semibold leading-snug">
                          {activeProblem.pairedArchitectureTitle}
                        </CardTitle>
                      {activeProblem.pairedArchitectureWhy && (
                        <CardDescription className="mt-1 text-[11px] leading-relaxed">
                          {activeProblem.pairedArchitectureWhy}
                        </CardDescription>
                      )}
                      </div>
                    </CardContent>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setBriefOpen(false);
                        createSampleAndOpen(
                          activeProblem.pairedArchitectureId!,
                          "mid",
                          15000,
                        );
                      }}
                      className="w-full shrink-0 gap-1 sm:w-auto"
                    >
                      <span>Open 3D Lab</span>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Button>
                  </Card>
                )}
            </div>

            <DialogFooter className="gap-2 border-t border-border/70 pt-4">
              {activeProblem.statementAvailable && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setBriefOpen(false);
                    loadProblem(nextProblem, codeMode, true);
                  }}
                  className="gap-1"
                >
                  <span>Next Problem</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              )}
              <Button type="button" onClick={() => setBriefOpen(false)}>
                Done
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* On-Demand Live Stats & Efficiency Dialog */}
        <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
          <DialogContent className="max-h-[min(90dvh,48rem)] gap-5 overflow-y-auto border border-border/80 bg-background/95 p-4 shadow-2xl backdrop-blur-sm sm:max-w-2xl sm:p-6">
            <DialogHeader className="gap-2.5 pr-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold",
                    verdictBadgeClass(efficiency.verdict),
                  )}
                >
                  {efficiency.score}/100 · {efficiency.verdict}
                </Badge>
                {efficiency.autoInvokedFn && (
                  <Badge
                    variant="secondary"
                    className="gap-1 font-mono text-[10px]"
                  >
                    <Sparkles className="size-3" aria-hidden="true" />
                    auto-ran {efficiency.autoInvokedFn}()
                  </Badge>
                )}
              </div>
              <DialogTitle className="pt-0.5 font-heading text-lg tracking-tight sm:text-xl">
                Live Efficiency &amp; Test Stats
              </DialogTitle>
              <DialogDescription className="max-w-xl text-xs leading-relaxed sm:text-[13px]">
                {efficiency.summary}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
                <Card
                  size="sm"
                  className="relative gap-0 overflow-hidden rounded-xl border-amber-500/20 bg-gradient-to-br from-amber-500/[0.08] via-card to-card p-3 shadow-none transition-colors hover:border-amber-500/40 sm:p-4"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                        <Zap className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Runtime</span>
                    </div>
                    <div className="mt-3 font-mono text-base font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-lg">
                      {efficiency.ops.toLocaleString()}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                      operations · {efficiency.durationMs.toFixed(2)} ms
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-0 rounded-xl border-sky-500/20 bg-gradient-to-br from-sky-500/[0.08] via-card to-card p-3 shadow-none transition-colors hover:border-sky-500/40 sm:p-4"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                        <Activity className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Accesses</span>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2 font-mono text-base font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-lg">
                      <span>{efficiency.reads}<span className="ml-0.5 text-[10px] font-medium text-sky-600 dark:text-sky-400">R</span></span>
                      <span className="text-muted-foreground/50">/</span>
                      <span>{efficiency.writes}<span className="ml-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-400">W</span></span>
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {efficiency.comparisons.toLocaleString()} comparisons
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-0 rounded-xl border-indigo-500/20 bg-gradient-to-br from-indigo-500/[0.08] via-card to-card p-3 shadow-none transition-colors hover:border-indigo-500/40 sm:p-4"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                        <Cpu className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Memory</span>
                    </div>
                    <div className="mt-3 font-mono text-base font-bold leading-none tracking-tight text-foreground tabular-nums sm:text-lg">
                      {efficiency.maxAuxItems.toLocaleString()}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                      auxiliary items · depth {efficiency.maxCallDepth}
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-0 rounded-xl border-emerald-500/20 bg-gradient-to-br from-emerald-500/[0.08] via-card to-card p-3 shadow-none transition-colors hover:border-emerald-500/40 sm:p-4"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <Gauge className="size-3.5" aria-hidden="true" />
                      </span>
                      <span className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">Complexity</span>
                    </div>
                    <div className="mt-3 font-mono text-base font-bold leading-none tracking-tight text-foreground sm:text-lg">
                      {efficiency.estimatedTime}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                      space {efficiency.estimatedSpace}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {efficiency.scalingSeries.length >= 2 && (
                <Card
                  size="sm"
                  className="gap-3 rounded-xl border-border/70 bg-muted/15 p-4 shadow-none md:p-5"
                >
                  <CardContent className="space-y-3 p-0">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span>Empirical Scaling (Ops vs Input Size N)</span>
                      <span className="font-mono text-muted-foreground">
                        Target: {activeProblem.timeComplexity}
                      </span>
                    </div>
                    <div className="flex h-16 items-end gap-3 pt-2">
                      {efficiency.scalingSeries.map((pt) => {
                        const heightPct = Math.max(
                          16,
                          Math.round((pt.ops / maxScaledOps) * 100),
                        );
                        return (
                          <div
                            key={pt.n}
                            className="flex flex-1 flex-col items-center gap-1"
                          >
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
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {efficiency.testResults.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground">
                      <span>Test cases</span>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full px-2 py-0.5 font-mono text-[10px]",
                          passedCount === efficiency.testResults.length
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
                        )}
                      >
                        {passedCount}/{efficiency.testResults.length} passed
                      </Badge>
                    </div>
                    {!activeProblem.metadataOnly && (
                      <span className="font-mono text-[10px] text-muted-foreground">
                        Target: {activeProblem.timeComplexity} · {activeProblem.spaceComplexity}
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {efficiency.testResults.map((t) => (
                      <Card
                        key={t.label}
                        size="sm"
                        className={cn(
                          "gap-2 rounded-xl bg-card p-3 font-mono shadow-none transition-colors sm:p-3.5",
                          t.passed
                            ? "border-emerald-500/20 hover:border-emerald-500/40"
                            : "border-rose-500/25 hover:border-rose-500/45",
                        )}
                      >
                        <CardContent className="flex min-w-0 flex-col gap-2 p-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                          <div className="flex min-w-0 items-center gap-2">
                            {t.passed ? (
                              <CheckCircle2 className="size-4 shrink-0 text-emerald-500" aria-hidden="true" />
                            ) : (
                              <XCircle className="size-4 shrink-0 text-rose-500" aria-hidden="true" />
                            )}
                            <span className="min-w-0 break-words text-[11px] font-medium text-foreground sm:text-xs">
                              {t.label}
                            </span>
                          </div>
                          <div className="min-w-0 pl-6 text-[10px] leading-relaxed text-muted-foreground sm:max-w-[58%] sm:pl-0 sm:text-right">
                            <span className="text-foreground/80">Actual</span>{" "}
                            <span className="break-all">{t.actual}</span>
                            <span className="mx-1.5 text-border">·</span>
                            <span>Expected</span>{" "}
                            <span className="break-all">{t.expected}</span>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {efficiency.tip && (
                <Card
                  size="sm"
                  className="gap-0 rounded-xl bg-muted/30 px-4 py-3.5 shadow-none"
                >
                  <CardContent className="p-0 font-mono text-[11px] text-muted-foreground">
                    Tip: {efficiency.tip}
                  </CardContent>
                </Card>
              )}
            </div>

            <DialogFooter>
              <Button type="button" onClick={() => setStatsOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

function ProblemNavigator({
  selectedProblemId,
  search,
  onSearchChange,
  onSelect,
  onGoHome,
  collapsed = false,
  onToggleCollapsed,
}: {
  selectedProblemId: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (problem: DSProblem) => void;
  onGoHome: () => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}) {
  const query = search.trim().toLowerCase();
  const matches = LEETCODE_PROBLEMS.filter((problem) => {
    if (!query) return true;
    return [
      problem.id,
      problem.title,
      problem.topic,
      problem.difficulty,
      problem.displayCode ?? '',
      String(problem.lcNumber),
    ].some((value) => value.toLowerCase().includes(query));
  });

  // Topics the user has explicitly opened (collapsed by default, except the
  // one hosting the selected problem). While searching, every matching topic
  // is forced open so results are never hidden behind a collapsed header.
  const [openTopics, setOpenTopics] = useState<ReadonlySet<string>>(() => {
    const selected = LEETCODE_PROBLEMS.find(
      (problem) => problem.id === selectedProblemId,
    );
    return new Set(selected ? [selected.topic] : []);
  });
  const [visibleProblemCounts, setVisibleProblemCounts] = useState<
    Record<string, number>
  >({});

  const isTopicOpen = (topic: string) => query !== "" || openTopics.has(topic);

  const handleTopicOpenChange = (topic: string, open: boolean) => {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (open) {
        next.add(topic);
      } else {
        next.delete(topic);
      }
      return next;
    });
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      <header
        className={cn(
          "border-b border-border",
          collapsed ? "px-2 py-4" : "space-y-5 px-4 py-5",
        )}
      >
        <div
          className={cn(
            "flex",
            collapsed ? "flex-col items-center gap-2" : "items-center gap-2.5",
          )}
        >
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            onClick={onGoHome}
            aria-label="Go to home"
            className="size-8 shrink-0"
          >
            <Home className="size-4" aria-hidden="true" />
          </Button>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-heading text-sm font-semibold">Problems</h1>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {matches.length}/{LEETCODE_PROBLEMS.length}
                </Badge>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Choose a challenge to load.
              </p>
            </div>
          )}
          {onToggleCollapsed && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={onToggleCollapsed}
              aria-label={
                collapsed
                  ? "Expand problem navigator"
                  : "Collapse problem navigator"
              }
              aria-expanded={!collapsed}
              className="size-8 shrink-0"
            >
              {collapsed ? (
                <ChevronRight className="size-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="size-4" aria-hidden="true" />
              )}
            </Button>
          )}
        </div>

        {!collapsed && (
          <label className="grid gap-1.5">
            <span className="text-[11px] font-medium text-foreground">
              Find a problem
            </span>
            <span className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search title, topic, or ID"
                className="h-9 pl-8 text-xs"
              />
            </span>
          </label>
        )}
      </header>

      {!collapsed && (
        <ScrollArea className="min-h-0 flex-1">
          <nav aria-label="Problems by topic" className="space-y-5 p-4">
            {TOPIC_GROUPS.map((topic) => {
              const topicProblems = matches.filter(
                (problem) => problem.topic === topic,
              );
              if (topicProblems.length === 0) return null;
              topicProblems.sort((a, b) => a.lcNumber - b.lcNumber);
              const isOpen = isTopicOpen(topic);
              const visibleCount =
                visibleProblemCounts[topic] ?? PROBLEM_NAVIGATOR_PAGE_SIZE;
              const visibleProblems = topicProblems.slice(0, visibleCount);
              const selectedTopicProblem = query
                ? undefined
                : topicProblems.find(
                    (problem) => problem.id === selectedProblemId,
                  );
              if (
                selectedTopicProblem &&
                !visibleProblems.some(
                  (problem) => problem.id === selectedTopicProblem.id,
                )
              ) {
                visibleProblems.push(selectedTopicProblem);
              }
              return (
                <Collapsible
                  key={topic}
                  open={isOpen}
                  onOpenChange={(nextOpen) =>
                    handleTopicOpenChange(topic, nextOpen)
                  }
                >
                  <section aria-label={topic} className="space-y-2">
                    <h2 className="m-0">
                      <CollapsibleTrigger className="justify-between px-2 py-1.5 hover:bg-muted/60">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <ChevronDown
                            className={cn(
                              "size-3 shrink-0 text-muted-foreground transition-transform duration-200",
                              isOpen ? "rotate-0" : "-rotate-90",
                            )}
                            aria-hidden="true"
                          />
                          <span className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                            {topic}
                          </span>
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground/75">
                          {topicProblems.length}
                        </span>
                      </CollapsibleTrigger>
                    </h2>
                    <CollapsiblePanel>
                      <div className="space-y-1.5 pb-1">
                        {visibleProblems.map((problem) => {
                          const isSelected = problem.id === selectedProblemId;
                          return (
                            <Button
                              key={problem.id}
                              type="button"
                              size="sm"
                              variant={isSelected ? "secondary" : "ghost"}
                              aria-current={isSelected ? "page" : undefined}
                              aria-pressed={isSelected}
                              onClick={() => onSelect(problem)}
                              className={cn(
                                "h-auto min-h-16 w-full justify-start gap-3 px-3 py-3 text-left",
                                isSelected && "ring-1 ring-primary/20",
                              )}
                            >
                              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                <span className="flex max-w-full items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="shrink-0 font-mono text-[9px]"
                                  >
                                    {problem.displayCode ?? problem.lcNumber}
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "shrink-0 text-[9px]",
                                      difficultyBadgeClass(problem.difficulty),
                                    )}
                                  >
                                    {problem.difficulty}
                                  </Badge>
                                </span>
                                <span className="line-clamp-2 text-xs leading-snug text-foreground">
                                  {problem.title}
                                </span>
                              </span>
                              {isSelected && (
                                <CheckCircle2
                                  className="size-4 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          );
                        })}
                        {topicProblems.length > visibleCount && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setVisibleProblemCounts((current) => ({
                                ...current,
                                [topic]: visibleCount + PROBLEM_NAVIGATOR_PAGE_SIZE,
                              }))
                            }
                            className="w-full justify-center text-[11px] text-muted-foreground"
                          >
                            Show more ({topicProblems.length - visibleCount} remaining)
                          </Button>
                        )}
                      </div>
                    </CollapsiblePanel>
                  </section>
                </Collapsible>
              );
            })}

            {matches.length === 0 && (
              <Card size="sm" className="border-dashed bg-muted/20 shadow-none">
                <CardContent className="flex flex-col items-center gap-3 px-5 py-8 text-center">
                  <Search
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-medium text-foreground">
                    No problems found
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Try a title, topic, difficulty, or LeetCode ID.
                  </p>
                </CardContent>
              </Card>
            )}
          </nav>
        </ScrollArea>
      )}
    </div>
  );
}
