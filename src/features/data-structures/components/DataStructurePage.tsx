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
} from "@/features/data-structures/components/CodeHighlight";
import { StructureVisualizer } from "@/features/data-structures/components/StructureVisualizer";
import {
  evaluateProblemCode,
  type LiveEvaluationResult,
} from "@/features/data-structures/lib/evaluator";
import { DS_PROBLEMS } from "@/features/data-structures/lib/presets";
import type {
  DSProblem,
  DifficultyLevel,
  EfficiencyVerdict,
} from "@/features/data-structures/types";
import { lessonKeyForProblem } from "@/features/learning/curriculum";
import { useWorkspace } from "@/features/workspace/WorkspaceContext";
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

/**
 * Route component reading optional ?problem= and ?mode= search params cleanly.
 */
export function DataStructurePage() {
  const search = useSearch({ strict: false }) as {
    problem?: string;
    mode?: string;
  };
  const initialProblem =
    DS_PROBLEMS.find((p) => p.id === search.problem) ?? DS_PROBLEMS[0];
  const initialMode: CodeMode =
    search.mode === "starter" ? "starter" : "solution";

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
  const { completedLessonIds, toggleLessonComplete, createSampleAndOpen } =
    useWorkspace();

  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    initialProblem.id,
  );
  const [codeMode, setCodeMode] = useState<CodeMode>(initialMode);
  const [problemSearch, setProblemSearch] = useState("");
  const [isProblemSheetOpen, setIsProblemSheetOpen] = useState(false);
  const [isProblemSidebarCollapsed, setIsProblemSidebarCollapsed] =
    useState(false);
  const activeProblemIdx = useMemo(() => {
    const foundIdx = DS_PROBLEMS.findIndex((p) => p.id === selectedProblemId);
    return foundIdx >= 0 ? foundIdx : 0;
  }, [selectedProblemId]);
  const activeProblem = DS_PROBLEMS[activeProblemIdx];
  const nextProblem = DS_PROBLEMS[(activeProblemIdx + 1) % DS_PROBLEMS.length];
  const isLessonComplete = completedLessonIds.includes(
    lessonKeyForProblem(activeProblem.id),
  );

  const initialSource =
    initialMode === "starter"
      ? initialProblem.starterCode
      : initialProblem.solutionCode;
  const [code, setCode] = useState<string>(initialSource);
  const [evaluation, setEvaluation] = useState<LiveEvaluationResult>(() =>
    evaluateProblemCode(initialSource, initialProblem),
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

  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const lastEvaluatedKeyRef = useRef<string>(
    `${initialProblem.id}::${initialSource}`,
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

  const loadProblem = (problem: DSProblem, mode: CodeMode, autoPlay = true) => {
    const nextSource =
      mode === "starter" ? problem.starterCode : problem.solutionCode;
    lastEvaluatedKeyRef.current = `${problem.id}::${nextSource}`;
    setSelectedProblemId(problem.id);
    setCodeMode(mode);
    setCode(nextSource);
    setCursorLine(1);
    setCopyStatus("idle");
    const next = evaluateProblemCode(nextSource, problem);
    setEvaluation(next);
    setStepIndex(0);
    setIsPlaying(autoPlay && next.execution.steps.length > 1);
  };

  const runCode = (sourceText = code, autoPlay = true) => {
    lastEvaluatedKeyRef.current = `${activeProblem.id}::${sourceText}`;
    const next = evaluateProblemCode(sourceText, activeProblem);
    setEvaluation(next);
    setStepIndex(0);
    setIsPlaying(autoPlay && next.execution.steps.length > 1);
  };

  // Live debounced execution as the user writes code
  useEffect(() => {
    if (!liveAutoRun) return;
    const key = `${activeProblem.id}::${code}`;
    if (key === lastEvaluatedKeyRef.current) return;

    const timer = window.setTimeout(() => {
      lastEvaluatedKeyRef.current = key;
      const next = evaluateProblemCode(code, activeProblem);
      setEvaluation(next);
      setIsPlaying(false);
      setStepIndex(Math.max(0, next.execution.steps.length - 1));
    }, 240);

    return () => window.clearTimeout(timer);
  }, [code, activeProblem, liveAutoRun]);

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
                  {activeProblem.lcNumber}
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
                className="shrink-0 font-mono text-[10px] size-4"
              >
                {activeProblem.lcNumber}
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

            <ToggleGroup
              aria-label="Code version"
              value={[codeMode]}
              onValueChange={(values) => {
                const nextMode = values[values.length - 1] as
                  CodeMode | undefined;
                if (nextMode)
                  loadProblem(activeProblem, nextMode, nextMode === "solution");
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
          className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12 p-0"
        >
          {/* LEFT PANE: Code Editor */}
          <Card
            role="region"
            aria-label="Code editor"
            className="code-editor w-full min-h-0 min-w-0 flex-col gap-0 rounded-none! border-x-0 border-y-0 bg-card shadow-none py-0 lg:col-span-5 lg:border-r"
          >
            <CardHeader className="flex min-w-0 shrink-0 flex-row items-center justify-between gap-3 rounded-none! border-b border-border bg-muted/30 px-3 py-2 pb-2!">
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
                    JavaScript · {lines.length} lines · {code.length} characters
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
                          loadProblem(activeProblem, codeMode, false);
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
            <CardFooter className="flex min-h-8 shrink-0 justify-between rounded-none! border-t border-border bg-muted/20 px-3 py-1 text-[10px] text-muted-foreground">
              <span className="font-mono">JavaScript</span>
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

          {/* RIGHT PANE: Visualizer Canvas */}
          <Card
            role="region"
            aria-label="Data structure visualizer"
            className="relative w-full min-h-0 min-w-0 flex-col gap-0 rounded-none border-0 bg-muted/20 shadow-none py-0 lg:col-span-7"
          >
            <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 rounded-none! border-b border-border bg-card/90 px-4 py-2 pb-2! backdrop-blur">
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
                    LC #{activeProblem.lcNumber} · Visualizer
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
            <CardFooter className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-none border-t border-border bg-card/95 px-4 py-2 backdrop-blur">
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
                  className={cn(
                    "text-[10px]",
                    difficultyBadgeClass(activeProblem.difficulty),
                  )}
                >
                  {activeProblem.difficulty}
                </Badge>
              </div>
              <DialogTitle className="pt-1 font-heading">
                {activeProblem.title}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {activeProblem.description}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                <Badge variant="outline">
                  Target Time: {activeProblem.timeComplexity}
                </Badge>
                <Badge variant="outline">
                  Target Space: {activeProblem.spaceComplexity}
                </Badge>
              </div>

              <Card
                size="sm"
                className="gap-0 rounded-xl bg-muted/30 p-3 font-mono text-[11px] shadow-none"
              >
                <CardContent className="space-y-1.5 p-0">
                  <div>
                    <span className="font-semibold text-foreground">
                      Input:{" "}
                    </span>
                    <span className="text-muted-foreground">
                      {activeProblem.exampleInput}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-foreground">
                      Output:{" "}
                    </span>
                    <span className="text-muted-foreground">
                      {activeProblem.exampleOutput}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {activeProblem.pairedArchitectureId &&
                activeProblem.pairedArchitectureTitle && (
                  <Card
                    size="sm"
                    className="flex-row items-center justify-between gap-3 rounded-xl bg-muted/20 p-3 shadow-none"
                  >
                    <CardContent className="min-w-0 p-0">
                      <CardTitle className="text-xs font-semibold">
                        Paired 3D Lab: {activeProblem.pairedArchitectureTitle}
                      </CardTitle>
                      {activeProblem.pairedArchitectureWhy && (
                        <CardDescription className="mt-0.5 text-[11px]">
                          {activeProblem.pairedArchitectureWhy}
                        </CardDescription>
                      )}
                    </CardContent>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => {
                        setBriefOpen(false);
                        createSampleAndOpen(
                          activeProblem.pairedArchitectureId!,
                          "mid",
                          15000,
                        );
                      }}
                      className="shrink-0 gap-1"
                    >
                      <Layers className="size-3" aria-hidden="true" />
                      <span>Open</span>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </Button>
                  </Card>
                )}
            </div>

            <DialogFooter className="gap-2">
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
                  className={cn(
                    "font-mono text-[10.5px] font-semibold",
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
              <DialogTitle className="pt-1 font-heading">
                Live Efficiency &amp; Test Stats
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                {efficiency.summary}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <Card
                  size="sm"
                  className="gap-1 rounded-xl bg-muted/25 p-3 shadow-none"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span>Runtime</span>
                      <Zap
                        className="size-3 text-amber-500"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                      {efficiency.ops.toLocaleString()} ops
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {efficiency.durationMs.toFixed(2)} ms
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-1 rounded-xl bg-muted/25 p-3 shadow-none"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span>Accesses</span>
                      <Activity
                        className="size-3 text-sky-500"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                      {efficiency.reads}R · {efficiency.writes}W
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {efficiency.comparisons} cmp
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-1 rounded-xl bg-muted/25 p-3 shadow-none"
                >
                  <CardContent className="p-0">
                    <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span>Memory</span>
                      <Cpu
                        className="size-3 text-indigo-500"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                      {efficiency.maxAuxItems} items
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      depth {efficiency.maxCallDepth}
                    </div>
                  </CardContent>
                </Card>

                <Card
                  size="sm"
                  className="gap-1 rounded-xl bg-muted/25 p-3 shadow-none"
                >
                  <CardContent className="p-0">
                    <div className="text-[10.5px] text-muted-foreground">
                      Complexity
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-foreground">
                      {efficiency.estimatedTime}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      Space {efficiency.estimatedSpace}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {efficiency.scalingSeries.length >= 2 && (
                <Card
                  size="sm"
                  className="gap-2 rounded-xl bg-muted/20 p-3 shadow-none"
                >
                  <CardContent className="space-y-2 p-0">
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
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
                    <span>
                      Test Cases ({passedCount}/{efficiency.testResults.length}{" "}
                      passed)
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      Target: {activeProblem.timeComplexity} ·{" "}
                      {activeProblem.spaceComplexity}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {efficiency.testResults.map((t) => (
                      <Card
                        key={t.label}
                        size="sm"
                        className="flex-row items-center justify-between gap-2 rounded-lg bg-card p-2 font-mono text-[11px] shadow-none"
                      >
                        <CardContent className="flex min-w-0 items-center gap-2 p-0">
                          {t.passed ? (
                            <CheckCircle2
                              className="size-3.5 shrink-0 text-emerald-500"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle
                              className="size-3.5 shrink-0 text-rose-500"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate text-foreground">
                            {t.label}
                          </span>
                        </CardContent>
                        <span className="shrink-0 text-muted-foreground">
                          {t.actual} (exp {t.expected})
                        </span>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {efficiency.tip && (
                <Card
                  size="sm"
                  className="gap-0 rounded-xl bg-muted/30 px-3 py-2 shadow-none"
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
  const matches = DS_PROBLEMS.filter((problem) => {
    if (!query) return true;
    return [
      problem.id,
      problem.title,
      problem.topic,
      problem.difficulty,
      String(problem.lcNumber),
    ].some((value) => value.toLowerCase().includes(query));
  });

  // Topics the user has explicitly opened (collapsed by default, except the
  // one hosting the selected problem). While searching, every matching topic
  // is forced open so results are never hidden behind a collapsed header.
  const [openTopics, setOpenTopics] = useState<ReadonlySet<string>>(() => {
    const selected = DS_PROBLEMS.find(
      (problem) => problem.id === selectedProblemId,
    );
    return new Set(selected ? [selected.topic] : []);
  });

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
          collapsed ? "px-2 py-3" : "space-y-4 px-3 py-4",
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
                  {matches.length}/{DS_PROBLEMS.length}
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
          <nav aria-label="Problems by topic" className="space-y-4 p-3">
            {TOPIC_GROUPS.map((topic) => {
              const topicProblems = matches.filter(
                (problem) => problem.topic === topic,
              );
              if (topicProblems.length === 0) return null;
              topicProblems.sort((a, b) => a.lcNumber - b.lcNumber);
              const isOpen = isTopicOpen(topic);
              return (
                <Collapsible
                  key={topic}
                  open={isOpen}
                  onOpenChange={(nextOpen) =>
                    handleTopicOpenChange(topic, nextOpen)
                  }
                >
                  <section aria-label={topic} className="space-y-1.5">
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
                      <div className="space-y-1 pb-0.5">
                        {topicProblems.map((problem) => {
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
                                "h-auto min-h-13 w-full justify-start gap-2.5 px-2.5 py-2 text-left",
                                isSelected && "ring-1 ring-primary/20",
                              )}
                            >
                              <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                <span className="flex max-w-full items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="shrink-0 font-mono text-[9px]"
                                  >
                                    {problem.lcNumber}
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
                      </div>
                    </CollapsiblePanel>
                  </section>
                </Collapsible>
              );
            })}

            {matches.length === 0 && (
              <Card size="sm" className="border-dashed bg-muted/20 shadow-none">
                <CardContent className="flex flex-col items-center gap-2 py-6 text-center">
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
