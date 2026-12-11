import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Copy,
  Eye,
  FilePlus2,
  FolderOpen,
  LayoutGrid,
  Layers3,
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
import {
  BlueprintContextMenu,
  SandboxFileContextMenu,
} from "@/features/layout/components/AcademyContextMenus";
import { AcademyFooter } from "@/features/layout/components/AcademyFooter";
import { AppTopNav } from "@/features/layout/components/AppTopNav";
import { SamplePreviewDialog } from "@/features/layout/components/SamplePreviewDialog";
import { getArchitectureArtwork } from "@/features/layout/components/architectureArtwork";
import { lessonKeyForArch } from "@/features/learning/curriculum";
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

const SAMPLE_CATEGORIES: Array<"All" | SampleCategory> = [
  "All",
  "Social & Realtime",
  "Cloud & Infrastructure",
  "AI & Automation",
  "Commerce & FinTech",
  "Media & Streaming",
];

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
 * Interactive dashboard for system design blueprints and saved workspaces.
 */
export function DashboardPage() {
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

  // Notebooks filters
  const [docView, setDocView] = useState<"cards" | "table">("cards");
  const [docSearch, setDocSearch] = useState("");
  const [docSorting, setDocSorting] = useState<SortingState>([
    { id: "updatedAt", desc: true },
  ]);

  const { data: sampleEntries = [] } = useSamplePreviewsQuery("mid");
  const featuredSample =
    sampleEntries.find(({ starter }) => starter.id === "news-feed") ??
    sampleEntries[0];
  const completedSet = useMemo(
    () => new Set(completedLessonIds),
    [completedLessonIds],
  );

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

  const openArchLab = (starterId: string, defaultRps: number) => {
    markLessonComplete(lessonKeyForArch(starterId));
    createSampleAndOpen(starterId, "mid", defaultRps);
  };

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-10 px-4 py-6 md:px-8 md:py-9">
          <section
            aria-labelledby="dashboard-title"
            className="academy-hero grid gap-7 p-5 sm:p-7 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10 lg:p-10"
          >
            <div className="relative z-10 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="gap-1.5 border-emerald-500/25 bg-emerald-500/[0.06] text-[10px]"
                >
                  <Sparkles className="size-3 text-emerald-600 dark:text-emerald-400" />
                  Interactive architecture lab
                </Badge>
                <span className="font-mono text-[10px] text-muted-foreground">
                  {sampleEntries.length} ready-to-explore blueprints
                </span>
              </div>

              <div className="space-y-3">
                <h1
                  id="dashboard-title"
                  className="academy-title font-heading text-foreground"
                >
                  Design the system. Simulate every request.
                </h1>
                <p className="academy-copy text-muted-foreground">
                  Explore real-world architectures, build your own canvas, and
                  trace how requests, messages, and events move through every
                  service—in 3D or 2D.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="#blueprints"
                  className={cn(
                    buttonVariants({
                      className: "gap-2",
                    }),
                  )}
                >
                  Explore architectures
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <Link
                  to="/studio"
                  className={cn(
                    buttonVariants({
                      variant: "outline",
                      className: "gap-2",
                    }),
                  )}
                >
                  Open 3D Studio
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={openArchitectInStudio}
                  className="gap-1.5"
                >
                  <Sparkles
                    className="size-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  Design with AI
                </Button>
              </div>

              <div className="grid max-w-lg grid-cols-3 gap-2 border-t border-border/70 pt-4">
                <div className="flex items-center gap-2">
                  <Layers3 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    21 sample systems
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Activity className="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    Trace every hop
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 shrink-0 text-violet-600 dark:text-violet-400" />
                  <span className="text-[10px] leading-tight text-muted-foreground">
                    AI-assisted design
                  </span>
                </div>
              </div>
            </div>

            <div className="relative min-w-0">
              {featuredSample?.preview ? (
                <div className="space-y-3">
                  <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950 shadow-inner">
                    <img
                      src="/images/studio-workspace.svg"
                      alt="System Design Studio canvas showing a real-time architecture with live request simulation"
                      className="block h-auto w-full"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-[9px]">
                          Featured blueprint
                        </Badge>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {featuredSample.starter.defaultRps.toLocaleString()} rps
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-foreground">
                        {featuredSample.starter.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {featuredSample.starter.tagline}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setInspectedSample(featuredSample.starter)
                        }
                      >
                        Preview
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          openArchLab(
                            featuredSample.starter.id,
                            featuredSample.starter.defaultRps,
                          )
                        }
                      >
                        Try it
                        <ArrowRight className="ml-1 size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="academy-grid-bg flex h-48 items-center justify-center rounded-xl border border-border bg-muted/30 sm:h-56">
                  <span className="font-mono text-xs text-muted-foreground">
                    Loading studio preview…
                  </span>
                </div>
              )}
            </div>
          </section>

          <section
            id="blueprints"
            aria-label="System Design blueprints"
            className="space-y-5"
          >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <h2 className="academy-section-title font-heading text-foreground">
                    Explore Architecture Blueprints ({filteredSamples.length})
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Browse the complete sample library. Preview each system or
                    open it in the interactive studio.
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
                  {filteredSamples.map(({ starter }) => {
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

                          <CardContent className="flex-1 space-y-2.5">
                            <img
                              src={getArchitectureArtwork(starter.category)}
                              alt={`${starter.category} architecture illustration`}
                              loading="lazy"
                              className="h-36 w-full rounded-xl border border-border/70 object-cover"
                            />
                            <div className="flex flex-wrap gap-1">
                              {starter.tags.slice(0, 4).map((tag) => (
                                <Badge
                                  key={tag}
                                  variant="outline"
                                  className="text-[9px] font-normal"
                                >
                                  {tag}
                                </Badge>
                              ))}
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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                <p className="font-mono text-[10px] text-muted-foreground">
                  Showing {filteredSamples.length} of {sampleEntries.length}{" "}
                  sample architectures
                </p>
                <Link
                  to="/system-design"
                  className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Open blueprint catalog
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
          </section>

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
                          {allFiles.length === 0 ? (
                            <span>
                              No notebooks yet.{' '}
                              <Link
                                to="/new"
                                className="font-medium text-foreground underline underline-offset-4"
                              >
                                Create your first notebook
                              </Link>
                              .
                            </span>
                          ) : (
                            <>No notebooks match &ldquo;{docSearch}&rdquo;.</>
                          )}
                        </TableCell>
                      </TableRow>
                    ) : (
                      workspaceTable.getRowModel().rows.map((row) => (
                        <SandboxFileContextMenu
                          key={row.id}
                          asTableRow
                          fileName={row.original.name}
                          fileSummary={`${row.original.nodeCount} nodes · ${row.original.trafficRps.toLocaleString()} rps`}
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
                {allFiles.length === 0 ? (
                  <Card className="col-span-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-muted/50">
                      <FilePlus2 className="size-5 text-muted-foreground" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">
                        Your notebook space is empty
                      </p>
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Create a blank architecture or choose a sample blueprint to start building.
                      </p>
                    </div>
                    <Link
                      to="/new"
                      className={cn(
                        buttonVariants({
                          size: "sm",
                          className: "mt-1 gap-1.5",
                        }),
                      )}
                    >
                      <FilePlus2 className="size-3.5" aria-hidden="true" />
                      Create your first notebook
                    </Link>
                  </Card>
                ) : filteredFiles.length === 0 && docSearch.trim() ? (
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
