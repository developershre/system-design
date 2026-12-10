import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Box,
  CheckCircle2,
  Circle,
  Code2,
  Copy,
  Eye,
  FilePlus2,
  FolderOpen,
  LayoutGrid,
  Search,
  Sparkles,
  Table2,
  X,
} from "lucide-react";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  DSProblem,
  DifficultyLevel,
  ProblemTopic,
} from "@/features/dsa/types";
import {
  BlueprintContextMenu,
  DsaProblemContextMenu,
  SandboxFileContextMenu,
} from "@/features/layout/components/AcademyContextMenus";
import { AcademyFooter } from "@/features/layout/components/AcademyFooter";
import { AppTopNav } from "@/features/layout/components/AppTopNav";
import { SamplePreviewDialog } from "@/features/layout/components/SamplePreviewDialog";
import {
  lessonKeyForArch,
  lessonKeyForProblem,
} from "@/features/learning/curriculum";
import {
  type SampleCategory,
  type StarterPromptIdea,
} from "@/features/system-design/architect/lib/generator";
import { ModuleSvgIcon } from "@/features/system-design/catalog/components/ModuleSvgIcon";
import { MODULE_MAP } from "@/features/system-design/catalog/lib/modules";
import { useWorkspace } from "@/features/system-design/workspace/WorkspaceContext";
import { useSamplePreviewsQuery } from "@/features/system-design/workspace/queries/useWorkspaceQueries";
import type { ArchitectureFile } from "@/features/system-design/types";
import { cn } from "cn";

export type DashboardTrack = "system-design" | "dsa";

const SAMPLE_CATEGORIES: Array<"All" | SampleCategory> = [
  "All",
  "Social & Realtime",
  "Cloud & Infrastructure",
  "AI & Automation",
  "Commerce & FinTech",
  "Media & Streaming",
];

const PROBLEM_TOPICS: Array<"All" | ProblemTopic> = [
  "All",
  "Arrays & Hashing",
  "Two Pointers",
  "Sliding Window",
  "Stack & Queue",
  "Binary Search",
  "Linked List",
  "Trees",
  "Graphs",
];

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

function formatUpdatedAt(timestamp: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function fileHasClientReturn(file: ArchitectureFile): boolean {
  const clientIds = new Set(
    file.nodes.filter((n) => n.type === "client").map((n) => n.id),
  );
  if (clientIds.size === 0) return false;
  return file.edges.some((e) => clientIds.has(e.to));
}

interface WorkspaceTableRow {
  id: string;
  name: string;
  folderName: string;
  nodeCount: number;
  edgeCount: number;
  trafficRps: number;
  hasClientReturn: boolean;
  updatedAt: number;
}

const fileTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  tableMeta: {} as {
    activeFileId: string;
    onOpenFile: (id: string) => void;
    onDuplicateFile: (id: string) => void;
  },
});

const fileTableHelper = createColumnHelper<
  typeof fileTableFeatures,
  WorkspaceTableRow
>();

const fileTableColumns = fileTableHelper.columns([
  fileTableHelper.accessor("name", {
    header: "Sandbox Notebook",
    cell: (info) => {
      const row = info.row.original;
      const isCurrent = row.id === info.table.options.meta?.activeFileId;
      return (
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{row.name}</span>
          {isCurrent && (
            <Badge variant="default" className="h-4 px-1.5 text-[9px]">
              Active
            </Badge>
          )}
        </div>
      );
    },
  }),
  fileTableHelper.accessor("folderName", {
    header: "Folder",
    cell: (info) => (
      <span className="text-muted-foreground">{info.getValue()}</span>
    ),
  }),
  fileTableHelper.accessor("nodeCount", {
    header: "Modules",
    sortFn: "basic",
    cell: (info) => (
      <span className="font-mono tabular-nums">{info.getValue()}</span>
    ),
  }),
  fileTableHelper.accessor("trafficRps", {
    header: "Load",
    sortFn: "basic",
    cell: (info) => (
      <span className="font-mono tabular-nums">
        {info.getValue().toLocaleString()} rps
      </span>
    ),
  }),
  fileTableHelper.accessor("hasClientReturn", {
    header: "Closed-Loop",
    cell: (info) => (
      <Badge
        variant={info.getValue() ? "outline" : "secondary"}
        className="text-[10px]"
      >
        {info.getValue() ? "Verified" : "Draft"}
      </Badge>
    ),
  }),
  fileTableHelper.accessor("updatedAt", {
    header: "Updated",
    sortFn: "basic",
    cell: (info) => (
      <span className="font-mono text-[11px] text-muted-foreground">
        {formatUpdatedAt(info.getValue())}
      </span>
    ),
  }),
  fileTableHelper.display({
    id: "actions",
    header: "",
    cell: (info) => {
      const row = info.row.original;
      return (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label={`Duplicate ${row.name}`}
            title="Duplicate"
            onClick={() => info.table.options.meta?.onDuplicateFile(row.id)}
          >
            <Copy className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => info.table.options.meta?.onOpenFile(row.id)}
            className="gap-1 text-[11px]"
          >
            Open
            <ArrowRight className="size-3" aria-hidden="true" />
          </Button>
        </div>
      );
    },
  }),
]);

/**
 * Interactive Dashboard (`/`) where users choose between System Design and DSA,
 * browse matching blueprints or questions, and jump into dedicated pages.
 */
export function HomePage() {
  const navigate = useNavigate();
  const searchParams = useSearch({ strict: false }) as { track?: string };
  const activeTrack: DashboardTrack =
    searchParams.track === "dsa" ? "dsa" : "system-design";

  const {
    allFiles,
    folders,
    activeFile,
    completedLessonIds,
    toggleLessonComplete,
    markLessonComplete,
    openFileInStudio,
    handleDuplicateFile,
    handleDeleteFile,
    createSampleAndOpen,
    openArchitectInStudio,
  } = useWorkspace();

  // System Design Dashboard filters
  const [archSearch, setArchSearch] = useState("");
  const [archCategory, setArchCategory] = useState<"All" | SampleCategory>(
    "All",
  );
  const [inspectedSample, setInspectedSample] =
    useState<StarterPromptIdea | null>(null);

  // DSA Dashboard filters
  const [dsaSearch, setDsaSearch] = useState("");
  const [dsaTopic, setDsaTopic] = useState<"All" | ProblemTopic>("All");
  const [dsaDifficulty, setDsaDifficulty] = useState<"All" | DifficultyLevel>(
    "All",
  );
  const [dsaProblems, setDsaProblems] = useState<DSProblem[] | null>(null);
  const [dsaProblemsError, setDsaProblemsError] = useState<string | null>(null);
  const [dsaProblemLoadAttempt, setDsaProblemLoadAttempt] = useState(0);

  useEffect(() => {
    if (activeTrack !== "dsa" || dsaProblems !== null) return;

    let isCurrent = true;
    import("@/features/dsa/data/leetcodeProblems")
      .then(({ LEETCODE_PROBLEMS }) => {
        if (isCurrent) {
          setDsaProblems(LEETCODE_PROBLEMS);
          setDsaProblemsError(null);
        }
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        console.error("[dashboard] Could not load DSA questions:", error);
        setDsaProblemsError("Could not load DSA questions. Please try again.");
      });

    return () => {
      isCurrent = false;
    };
  }, [activeTrack, dsaProblems, dsaProblemLoadAttempt]);

  // Notebooks filters
  const [docView, setDocView] = useState<"cards" | "table">("cards");
  const [docSearch, setDocSearch] = useState("");
  const [docSorting, setDocSorting] = useState<SortingState>([
    { id: "updatedAt", desc: true },
  ]);

  const { data: sampleEntries = [] } = useSamplePreviewsQuery("mid");
  const completedSet = useMemo(
    () => new Set(completedLessonIds),
    [completedLessonIds],
  );

  const archDoneCount = sampleEntries.filter((e) =>
    completedSet.has(lessonKeyForArch(e.starter.id)),
  ).length;
  const archPct =
    sampleEntries.length > 0
      ? Math.round((archDoneCount / sampleEntries.length) * 100)
      : 0;

  const dsaDoneCount = dsaProblems
    ? dsaProblems.filter((p) =>
        completedSet.has(lessonKeyForProblem(p.id)),
      ).length
    : [...completedSet].filter((id) => id.startsWith("ds:")).length;
  const dsaProblemCount = dsaProblems?.length ?? null;
  const dsaPct =
    dsaProblemCount
      ? Math.round((dsaDoneCount / dsaProblemCount) * 100)
      : 0;

  const filteredSamples = useMemo(() => {
    const q = archSearch.trim().toLowerCase();
    return sampleEntries.filter(({ starter }) => {
      if (archCategory !== "All" && starter.category !== archCategory)
        return false;
      if (!q) return true;
      return (
        starter.title.toLowerCase().includes(q) ||
        starter.tagline.toLowerCase().includes(q) ||
        starter.category.toLowerCase().includes(q) ||
        starter.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sampleEntries, archSearch, archCategory]);

  const filteredProblems = useMemo(() => {
    if (!dsaProblems) return [];
    const q = dsaSearch.trim().toLowerCase();
    return dsaProblems.filter((p) => {
      if (dsaTopic !== "All" && p.topic !== dsaTopic) return false;
      if (dsaDifficulty !== "All" && p.difficulty !== dsaDifficulty)
        return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.displayCode?.toLowerCase().includes(q) ?? false) ||
        String(p.lcNumber).includes(q)
      );
    });
  }, [dsaProblems, dsaSearch, dsaTopic, dsaDifficulty]);

  const folderNameById = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder.name])),
    [folders],
  );

  const filteredFiles = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    const sorted = [...allFiles].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        (f.folderId &&
          folderNameById.get(f.folderId)?.toLowerCase().includes(q)),
    );
  }, [allFiles, docSearch, folderNameById]);

  const tableRows = useMemo<WorkspaceTableRow[]>(
    () =>
      allFiles.map((file) => ({
        id: file.id,
        name: file.name,
        folderName: file.folderId
          ? (folderNameById.get(file.folderId) ?? "Root")
          : "Root",
        nodeCount: file.nodes.length,
        edgeCount: file.edges.length,
        trafficRps: file.trafficRps,
        hasClientReturn: fileHasClientReturn(file),
        updatedAt: file.updatedAt,
      })),
    [allFiles, folderNameById],
  );

  const workspaceTable = useTable({
    features: fileTableFeatures,
    columns: fileTableColumns,
    data: tableRows,
    state: {
      sorting: docSorting,
      globalFilter: docSearch,
    },
    onSortingChange: setDocSorting,
    onGlobalFilterChange: setDocSearch,
    meta: {
      activeFileId: activeFile.id,
      onOpenFile: openFileInStudio,
      onDuplicateFile: handleDuplicateFile,
    },
  });

  const selectTrack = (track: DashboardTrack) => {
    void navigate({
      to: "/",
      search: track === "system-design" ? {} : { track },
    });
  };

  const openArchLab = (starterId: string, defaultRps: number) => {
    markLessonComplete(lessonKeyForArch(starterId));
    createSampleAndOpen(starterId, "mid", defaultRps);
  };

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-10 px-4 py-8 md:px-8 md:py-10">
          {/* Dashboard Track Chooser Header */}
          <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <span className="font-mono text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Learning Dashboard
                </span>
                <h1 className="academy-title font-heading text-foreground">
                  Choose what to build or solve.
                </h1>
                <p className="text-sm text-muted-foreground">
                  Switch between <strong>System Design</strong> and{" "}
                  <strong>DSA</strong> below to preview blueprints or questions
                  and launch their dedicated workspaces.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={openArchitectInStudio}
                  className="gap-1.5 text-xs"
                >
                  <Sparkles
                    className="size-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  AI Architect
                </Button>
                <Link
                  to="/new"
                  className={cn(
                    buttonVariants({
                      size: "sm",
                      className: "gap-1.5 text-xs",
                    }),
                  )}
                >
                  <FilePlus2 className="size-3.5" aria-hidden="true" />
                  New Sandbox
                </Link>
              </div>
            </div>

            {/* Two Primary Mode Selector Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              {/* Track 1: System Design */}
              <Card
                className={cn(
                  "group relative flex flex-col justify-between gap-5 rounded-2xl border bg-card p-6 transition-all",
                  activeTrack === "system-design"
                    ? "border-emerald-500/60 ring-2 ring-emerald-500/20 shadow-sm"
                    : "border-border hover:border-foreground/30",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <Link
                    to="/"
                    search={{}}
                    className="flex flex-1 items-start gap-3.5 text-left"
                  >
                    <div
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        activeTrack === "system-design"
                          ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                          : "border-border bg-muted/50 text-foreground",
                      )}
                    >
                      <Box className="size-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="font-heading text-lg font-bold text-foreground">
                          System Design
                        </h2>
                        {activeTrack === "system-design" && (
                          <Badge className="h-5 bg-emerald-600 px-2 text-[10px] text-white dark:bg-emerald-500 dark:text-slate-950">
                            Selected
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {sampleEntries.length} architecture blueprints ·{" "}
                        {allFiles.length} saved sandboxes · 3D traffic &amp;
                        sharding simulation
                      </p>
                    </div>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-2.5">
                    <div
                      role="progressbar"
                      aria-label="System Design blueprints completed"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={archPct}
                      aria-valuetext={`${archDoneCount} of ${sampleEntries.length} blueprints completed`}
                      className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        style={{ width: `${Math.max(4, archPct)}%` }}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {archDoneCount}/{sampleEntries.length} ({archPct}%)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={
                        activeTrack === "system-design"
                          ? "secondary"
                          : "outline"
                      }
                      aria-pressed={activeTrack === "system-design"}
                      onClick={() => selectTrack("system-design")}
                      className="text-xs"
                    >
                      {activeTrack === "system-design"
                        ? "Viewing Below"
                        : "Show Blueprints"}
                    </Button>
                    <Link
                      to="/system-design"
                      className={cn(
                        buttonVariants({
                          size: "xs",
                          className: "gap-1 text-xs",
                        }),
                      )}
                    >
                      <span>Blueprints Page</span>
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>

              {/* Track 2: DSA */}
              <Card
                className={cn(
                  "group relative flex flex-col justify-between gap-5 rounded-2xl border bg-card p-6 transition-all",
                  activeTrack === "dsa"
                    ? "border-emerald-500/60 ring-2 ring-emerald-500/20 shadow-sm"
                    : "border-border hover:border-foreground/30",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <Link
                    to="/"
                    search={{ track: "dsa" }}
                    className="flex flex-1 items-start gap-3.5 text-left"
                  >
                    <div
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                        activeTrack === "dsa"
                          ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                          : "border-border bg-muted/50 text-foreground",
                      )}
                    >
                      <Code2 className="size-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h2 className="font-heading text-lg font-bold text-foreground">
                          DSA &amp; Algorithms
                        </h2>
                        {activeTrack === "dsa" && (
                          <Badge className="h-5 bg-emerald-600 px-2 text-[10px] text-white dark:bg-emerald-500 dark:text-slate-950">
                            Selected
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Explore LeetCode problems with local code editing and
                        data-structure visualization
                      </p>
                    </div>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-2.5">
                    {dsaProblemCount === null ? (
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {dsaDoneCount} solved
                      </span>
                    ) : (
                      <>
                        <div
                          role="progressbar"
                          aria-label="DSA questions solved"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={dsaPct}
                          aria-valuetext={`${dsaDoneCount} of ${dsaProblemCount} questions solved`}
                          className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"
                        >
                          <div
                            style={{ width: `${Math.max(4, dsaPct)}%` }}
                            className="h-full rounded-full bg-emerald-500"
                          />
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {dsaDoneCount}/{dsaProblemCount} ({dsaPct}%)
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant={activeTrack === "dsa" ? "secondary" : "outline"}
                      aria-pressed={activeTrack === "dsa"}
                      onClick={() => selectTrack("dsa")}
                      className="text-xs"
                    >
                      {activeTrack === "dsa"
                        ? "Viewing Below"
                        : "Show Questions"}
                    </Button>
                    <Link
                      to="/dsa"
                      className={cn(
                        buttonVariants({
                          size: "xs",
                          className: "gap-1 text-xs",
                        }),
                      )}
                    >
                      <span>Questions Page</span>
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            </div>
          </section>

          {/* Dynamic Track Section */}
          {activeTrack === "system-design" ? (
            <section
              aria-label="System Design blueprints"
              className="space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <h2 className="academy-section-title font-heading text-foreground">
                    System Design Blueprints ({filteredSamples.length})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Pick a production blueprint to inspect its topology or
                    launch directly in 3D Studio.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/system-design"
                    className={cn(
                      buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    All Blueprints
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/studio"
                    className={cn(
                      buttonVariants({
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    Open 3D Studio
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_CATEGORIES.map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      size="xs"
                      variant={archCategory === cat ? "default" : "outline"}
                      aria-pressed={archCategory === cat}
                      onClick={() => setArchCategory(cat)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {cat}
                    </Button>
                  ))}
                </div>
                <div className="relative w-full lg:w-72">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    aria-label="Filter blueprints"
                    value={archSearch}
                    onChange={(e) => setArchSearch(e.target.value)}
                    placeholder="Filter blueprints..."
                    className="h-8 pr-7 pl-8 text-xs"
                  />
                  {archSearch && (
                    <button
                      type="button"
                      onClick={() => setArchSearch("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {filteredSamples.length === 0 ? (
                <Card className="flex flex-col items-center gap-2 p-10 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    No matching blueprints
                  </p>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setArchSearch("");
                      setArchCategory("All");
                    }}
                  >
                    Reset filters
                  </Button>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredSamples.slice(0, 6).map(({ starter, preview }) => {
                    const previewNodes = preview?.nodes ?? [];
                    const archKey = lessonKeyForArch(starter.id);
                    const isDone = completedSet.has(archKey);
                    return (
                      <BlueprintContextMenu
                        key={starter.id}
                        sample={starter}
                        isCompleted={isDone}
                        onInspect={() => setInspectedSample(starter)}
                        onOpenStudio={() =>
                          openArchLab(starter.id, starter.defaultRps)
                        }
                        onToggleComplete={() => toggleLessonComplete(archKey)}
                        onOpenPairedProblem={(problemId) =>
                          void navigate({
                            to: "/editor",
                            search: { problem: problemId, mode: "starter" },
                          })
                        }
                      >
                        <Card className="academy-hover-card h-full">
                          <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                              <Badge
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {starter.category}
                              </Badge>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {starter.defaultRps.toLocaleString()} rps
                              </span>
                            </div>
                            <CardTitle className="flex items-center gap-1.5 pt-0.5 font-heading text-sm font-bold">
                              {isDone && (
                                <CheckCircle2
                                  className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="break-words">
                                {starter.title}
                              </span>
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {starter.tagline}
                            </CardDescription>
                          </CardHeader>

                          <CardContent>
                            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/25 p-2">
                              {previewNodes.slice(0, 5).map((node) => (
                                <span
                                  key={node.id}
                                  title={
                                    MODULE_MAP[node.type]?.label ?? node.name
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-border bg-card px-1.5 py-0.5 text-[10px]"
                                >
                                  <ModuleSvgIcon
                                    type={node.type}
                                    className="size-3"
                                  />
                                  <span className="max-w-16 truncate">
                                    {node.name}
                                  </span>
                                </span>
                              ))}
                              {previewNodes.length > 5 && (
                                <Badge
                                  variant="secondary"
                                  className="h-5 px-1.5 font-mono text-[9px]"
                                >
                                  +{previewNodes.length - 5}
                                </Badge>
                              )}
                            </div>
                          </CardContent>

                          <CardFooter className="mt-auto justify-between gap-2 border-t border-border py-2.5">
                            <Button
                              type="button"
                              size="xs"
                              variant="ghost"
                              onClick={() => setInspectedSample(starter)}
                              className="gap-1 text-xs"
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              Inspect
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              onClick={() =>
                                openArchLab(starter.id, starter.defaultRps)
                              }
                              className="gap-1 text-xs"
                            >
                              <span>Launch 3D</span>
                              <ArrowRight
                                className="size-3"
                                aria-hidden="true"
                              />
                            </Button>
                          </CardFooter>
                        </Card>
                      </BlueprintContextMenu>
                    );
                  })}
                </div>
              )}

              {filteredSamples.length > 6 && (
                <div className="flex justify-center pt-1">
                  <Link
                    to="/system-design"
                    className={cn(
                      buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    View all {filteredSamples.length} blueprints on System
                    Design page
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          ) : (
            <section aria-label="DSA questions" className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <h2 className="academy-section-title font-heading text-foreground">
                    DSA Questions
                    {dsaProblems && ` (${filteredProblems.length})`}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Select any problem to solve and visualize live in Code Lab,
                    or open the full question bank.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/dsa"
                    className={cn(
                      buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    All Questions
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/editor"
                    className={cn(
                      buttonVariants({
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    Open Code Lab
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Filter Bar */}
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:w-72">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      aria-label="Filter DSA questions"
                      value={dsaSearch}
                      onChange={(e) => setDsaSearch(e.target.value)}
                      placeholder="Filter LC #, Two Sum, BST..."
                      className="h-8 pr-7 pl-8 text-xs"
                    />
                    {dsaSearch && (
                      <button
                        type="button"
                        onClick={() => setDsaSearch("")}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {(["All", "Easy", "Medium", "Hard"] as const).map(
                      (diff) => (
                        <Button
                          key={diff}
                          type="button"
                          size="xs"
                          variant={
                            dsaDifficulty === diff ? "secondary" : "outline"
                          }
                          aria-pressed={dsaDifficulty === diff}
                          onClick={() => setDsaDifficulty(diff)}
                          className="h-7 px-2.5 text-[11px]"
                        >
                          {diff}
                        </Button>
                      ),
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                  {PROBLEM_TOPICS.map((topic) => (
                    <Button
                      key={topic}
                      type="button"
                      size="xs"
                      variant={dsaTopic === topic ? "default" : "outline"}
                      aria-pressed={dsaTopic === topic}
                      onClick={() => setDsaTopic(topic)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {topic}
                    </Button>
                  ))}
                </div>
              </div>

              {dsaProblemsError ? (
                <Card
                  role="alert"
                  className="flex flex-col items-center gap-2 p-10 text-center"
                >
                  <p className="text-sm font-semibold text-foreground">
                    {dsaProblemsError}
                  </p>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setDsaProblemsError(null);
                      setDsaProblemLoadAttempt((attempt) => attempt + 1);
                    }}
                  >
                    Retry
                  </Button>
                </Card>
              ) : dsaProblems === null ? (
                <Card
                  role="status"
                  aria-live="polite"
                  className="p-10 text-center text-sm text-muted-foreground"
                >
                  Loading DSA questions...
                </Card>
              ) : filteredProblems.length === 0 ? (
                <Card className="flex flex-col items-center gap-2 p-10 text-center">
                  <p className="text-sm font-semibold text-foreground">
                    No matching questions
                  </p>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => {
                      setDsaSearch("");
                      setDsaTopic("All");
                      setDsaDifficulty("All");
                    }}
                  >
                    Reset filters
                  </Button>
                </Card>
              ) : (
                <Card className="overflow-hidden p-0">
                  <Table className="text-xs">
                    <TableHeader className="bg-muted/45 text-[11px] font-semibold">
                      <TableRow>
                        <TableHead className="w-10 px-4">Done</TableHead>
                        <TableHead className="px-4">#</TableHead>
                        <TableHead className="px-4">Problem</TableHead>
                        <TableHead className="px-4">Topic</TableHead>
                        <TableHead className="px-4">Difficulty</TableHead>
                        <TableHead className="px-4">Target</TableHead>
                        <TableHead className="px-4 text-right">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProblems.slice(0, 8).map((problem) => {
                        const key = lessonKeyForProblem(problem.id);
                        const done = completedSet.has(key);
                        return (
                          <DsaProblemContextMenu
                            key={problem.id}
                            asTableRow
                            problem={problem}
                            isSolved={done}
                            onOpenLab={(mode) =>
                              void navigate({
                                to: "/editor",
                                search: { problem: problem.id, mode },
                              })
                            }
                            onToggleSolved={() => toggleLessonComplete(key)}
                            onOpenPairedArch={(archId) =>
                              createSampleAndOpen(archId, "mid", 15000)
                            }
                          >
                            <TableCell className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleLessonComplete(key)}
                                aria-label={`Mark ${problem.title} solved`}
                                aria-pressed={done}
                                className="flex items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                              >
                                {done ? (
                                  <CheckCircle2
                                    className="size-4 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono text-muted-foreground">
                              {problem.displayCode ?? `LC ${problem.lcNumber}`}
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <Link
                                to="/editor"
                                search={{
                                  problem: problem.id,
                                  mode: "starter",
                                }}
                                className="font-semibold text-foreground hover:underline"
                              >
                                {problem.title}
                              </Link>
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge
                                variant="secondary"
                                className="text-[10px]"
                              >
                                {problem.topic}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px]",
                                  difficultyBadgeClass(problem.difficulty),
                                )}
                              >
                                {problem.difficulty}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                              {problem.timeComplexity}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Link
                                  to="/editor"
                                  search={{
                                    problem: problem.id,
                                    mode: "starter",
                                  }}
                                  className={cn(
                                    buttonVariants({
                                      variant: "outline",
                                      size: "xs",
                                      className: "gap-1 text-[11px]",
                                    }),
                                  )}
                                >
                                  Open in editor
                                </Link>
                              </div>
                            </TableCell>
                          </DsaProblemContextMenu>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Card>
              )}

              {filteredProblems.length > 8 && (
                <div className="flex justify-center pt-1">
                  <Link
                    to="/dsa"
                    className={cn(
                      buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "gap-1.5 text-xs",
                      }),
                    )}
                  >
                    View all {filteredProblems.length} questions on DSA page
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          )}

          <Separator />

          {/* Personal Sandbox Notebooks */}
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Workspace Storage
                </span>
                <h2 className="academy-section-title font-heading text-foreground">
                  My Sandbox Notebooks ({allFiles.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-48 sm:w-56">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    aria-label="Filter sandbox notebooks"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Filter notebooks..."
                    className="h-9 pl-8 text-xs"
                  />
                </div>

                <div className="flex items-center rounded-lg border border-border bg-muted/60 p-0.5">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={docView === "cards" ? "secondary" : "ghost"}
                    onClick={() => setDocView("cards")}
                    aria-label="Cards view"
                    aria-pressed={docView === "cards"}
                    className="size-7.5"
                  >
                    <LayoutGrid className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={docView === "table" ? "secondary" : "ghost"}
                    onClick={() => setDocView("table")}
                    aria-label="Table view"
                    aria-pressed={docView === "table"}
                    className="size-7.5"
                  >
                    <Table2 className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>

                <Link
                  to="/new"
                  className={cn(
                    buttonVariants({
                      variant: "outline",
                      size: "sm",
                      className: "h-9 gap-1.5 text-xs",
                    }),
                  )}
                >
                  <FilePlus2 className="size-3.5" aria-hidden="true" />
                  New Sandbox
                </Link>
              </div>
            </div>

            {docView === "table" ? (
              <Card className="overflow-hidden p-0">
                <Table className="text-xs">
                  <TableHeader className="bg-muted/45 text-[11px] font-semibold">
                    {workspaceTable.getHeaderGroups().map((group) => (
                      <TableRow key={group.id}>
                        {group.headers.map((header) => {
                          const canSort = header.column.getCanSort();
                          const sorted = header.column.getIsSorted();
                          const ariaSort =
                            sorted === "asc"
                              ? "ascending"
                              : sorted === "desc"
                                ? "descending"
                                : canSort
                                  ? "none"
                                  : undefined;
                          return (
                            <TableHead
                              key={header.id}
                              aria-sort={ariaSort}
                              className="px-4"
                            >
                              {header.isPlaceholder ? null : canSort ? (
                                <button
                                  type="button"
                                  onClick={header.column.getToggleSortingHandler()}
                                  className="inline-flex items-center gap-1 hover:text-foreground"
                                >
                                  <workspaceTable.FlexRender header={header} />
                                  {sorted === "asc" ? (
                                    <ArrowUp
                                      className="size-3"
                                      aria-hidden="true"
                                    />
                                  ) : sorted === "desc" ? (
                                    <ArrowDown
                                      className="size-3"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <ArrowUpDown
                                      className="size-3 opacity-40"
                                      aria-hidden="true"
                                    />
                                  )}
                                </button>
                              ) : (
                                <workspaceTable.FlexRender header={header} />
                              )}
                            </TableHead>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {workspaceTable.getRowModel().rows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={fileTableColumns.length}
                          className="py-10 text-center text-xs text-muted-foreground"
                        >
                          No notebooks match &ldquo;{docSearch}&rdquo;.
                        </TableCell>
                      </TableRow>
                    ) : (
                      workspaceTable.getRowModel().rows.map((row) => (
                        <SandboxFileContextMenu
                          key={row.id}
                          asTableRow
                          fileName={row.original.name}
                          fileSummary={`${row.original.nodeCount} nodes · ${row.original.trafficRps.toLocaleString()} rps`}
                          canDelete={allFiles.length > 1}
                          onOpen={() => openFileInStudio(row.original.id)}
                          onDuplicate={() =>
                            handleDuplicateFile(row.original.id)
                          }
                          onDelete={() => handleDeleteFile(row.original.id)}
                        >
                          {row.getAllCells().map((cell) => (
                            <TableCell key={cell.id} className="px-4 py-3">
                              <workspaceTable.FlexRender cell={cell} />
                            </TableCell>
                          ))}
                        </SandboxFileContextMenu>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFiles.length === 0 && docSearch.trim() ? (
                  <Card className="col-span-full flex flex-col items-center justify-center gap-2 p-8 text-center">
                    <p className="text-sm font-semibold text-foreground">
                      No matching notebooks for &ldquo;{docSearch}&rdquo;
                    </p>
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => setDocSearch("")}
                      className="mt-1"
                    >
                      Clear filter
                    </Button>
                  </Card>
                ) : (
                  filteredFiles.slice(0, 6).map((file) => {
                    const isCurrent = file.id === activeFile.id;
                    const folderName = file.folderId
                      ? folderNameById.get(file.folderId)
                      : null;
                    const isClosedLoop = fileHasClientReturn(file);
                    return (
                      <SandboxFileContextMenu
                        key={file.id}
                        fileName={file.name}
                        fileSummary={file.summary || file.prompt}
                        canDelete={allFiles.length > 1}
                        onOpen={() => openFileInStudio(file.id)}
                        onDuplicate={() => handleDuplicateFile(file.id)}
                        onDelete={() => handleDeleteFile(file.id)}
                      >
                        <Card
                          size="sm"
                          className={cn(
                            "academy-hover-card h-full",
                            isCurrent &&
                              "border-foreground/30 ring-1 ring-foreground/15",
                          )}
                        >
                          <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                {isCurrent && (
                                  <Badge
                                    variant="default"
                                    className="h-4 px-1.5 text-[9px]"
                                  >
                                    Active
                                  </Badge>
                                )}
                                {folderName && (
                                  <Badge
                                    variant="outline"
                                    className="h-4 gap-1 px-1.5 text-[9px]"
                                  >
                                    <FolderOpen
                                      className="size-2.5"
                                      aria-hidden="true"
                                    />
                                    {folderName}
                                  </Badge>
                                )}
                                {isClosedLoop && (
                                  <Badge
                                    variant="outline"
                                    className="h-4 border-emerald-500/35 bg-emerald-500/10 px-1.5 text-[9px] text-emerald-700 dark:text-emerald-300"
                                  >
                                    Closed-Loop
                                  </Badge>
                                )}
                              </div>
                              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                                {formatUpdatedAt(file.updatedAt)}
                              </span>
                            </div>
                            <CardTitle className="break-words pt-0.5 font-heading text-sm font-bold">
                              {file.name}
                            </CardTitle>
                            <CardDescription className="text-xs leading-relaxed">
                              {file.summary ||
                                file.prompt ||
                                "Blank lab ready for system blocks and simulation."}
                            </CardDescription>
                          </CardHeader>

                          <CardContent className="space-y-2">
                            <div className="flex flex-wrap items-center gap-1">
                              {file.nodes.slice(0, 4).map((node) => (
                                <span
                                  key={node.id}
                                  title={
                                    MODULE_MAP[node.type]?.label ?? node.name
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/45 px-1.5 py-0.5 text-[10px] text-foreground/90"
                                >
                                  <ModuleSvgIcon
                                    type={node.type}
                                    className="size-3"
                                  />
                                  <span className="max-w-20 truncate">
                                    {node.name}
                                  </span>
                                </span>
                              ))}
                              {file.nodes.length > 4 && (
                                <Badge
                                  variant="secondary"
                                  className="h-5 px-1.5 font-mono text-[9px]"
                                >
                                  +{file.nodes.length - 4}
                                </Badge>
                              )}
                            </div>
                          </CardContent>

                          <CardFooter className="mt-auto justify-between gap-2 border-t border-border py-2.5">
                            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                              {file.nodes.length} nodes · {file.edges.length}{" "}
                              links · {file.trafficRps.toLocaleString()} rps
                            </span>
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                aria-label={`Duplicate ${file.name}`}
                                title="Duplicate notebook"
                                onClick={() => handleDuplicateFile(file.id)}
                              >
                                <Copy className="size-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                onClick={() => openFileInStudio(file.id)}
                                className="gap-1 px-2.5 text-[11px]"
                              >
                                <span>Open</span>
                                <ArrowRight
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </CardFooter>
                        </Card>
                      </SandboxFileContextMenu>
                    );
                  })
                )}

                <Link
                  to="/new"
                  className="group flex min-h-44 flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-border bg-muted/20 p-6 text-center transition-colors hover:border-foreground/35 hover:"
                >
                  <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-card shadow-2xs transition-transform group-hover:scale-105">
                    <FilePlus2
                      className="size-5 text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-sm font-semibold text-foreground">
                    Create New Sandbox
                  </span>
                  <span className="max-w-56 text-xs leading-relaxed text-muted-foreground">
                    Start blank, prompt AI Architect, or import an existing
                    workspace JSON.
                  </span>
                </Link>
              </div>
            )}
          </section>
        </div>

        <AcademyFooter />
      </main>

      <SamplePreviewDialog
        sample={inspectedSample}
        detailLevel="mid"
        onClose={() => setInspectedSample(null)}
        onOpenInStudio={(target) => openArchLab(target.id, target.defaultRps)}
        ctaLabel="Open in 3D Studio"
      />
    </div>
  );
}
