import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  FilePlus2,
  FolderOpen,
  GraduationCap,
  Layers,
  LayoutGrid,
  Play,
  Search,
  Sparkles,
  Table2,
} from 'lucide-react'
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
} from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { STARTER_PROMPTS } from '@/features/system-design/architect/lib/generator'
import { IsometricNodeGraphic } from '@/features/system-design/canvas/components/IsometricNodeGraphic'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import { AppTopNav } from '@/features/home/components/AppTopNav'
import { BrandLogo } from '@/features/layout/components/BrandLogo'
import {
  COURSE_TRACKS,
  lessonKeyForArch,
  lessonKeyForProblem,
} from '@/features/learning/curriculum'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import type { ArchitectureFile } from '@/types/design'
import { cn } from 'cn'

function formatUpdatedAt(timestamp: number): string {
  const diffSec = Math.max(0, Math.round((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.round(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function fileHasClientReturn(file: ArchitectureFile): boolean {
  const clientIds = new Set(file.nodes.filter((n) => n.type === 'client').map((n) => n.id))
  if (clientIds.size === 0) return false
  return file.edges.some((e) => clientIds.has(e.to))
}

interface WorkspaceTableRow {
  id: string
  name: string
  folderName: string
  nodeCount: number
  edgeCount: number
  trafficRps: number
  hasClientReturn: boolean
  updatedAt: number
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
    activeFileId: string
    onOpenFile: (id: string) => void
    onDuplicateFile: (id: string) => void
  },
})

const fileTableHelper = createColumnHelper<typeof fileTableFeatures, WorkspaceTableRow>()

const fileTableColumns = fileTableHelper.columns([
  fileTableHelper.accessor('name', {
    header: 'Sandbox Notebook',
    cell: (info) => {
      const row = info.row.original
      const isCurrent = row.id === info.table.options.meta?.activeFileId
      return (
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{row.name}</span>
          {isCurrent && (
            <Badge variant="default" className="h-4 px-1.5 text-[9px]">
              Active
            </Badge>
          )}
        </div>
      )
    },
  }),
  fileTableHelper.accessor('folderName', {
    header: 'Folder',
    cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
  }),
  fileTableHelper.accessor('nodeCount', {
    header: 'Modules',
    sortFn: 'basic',
    cell: (info) => <span className="font-mono tabular-nums">{info.getValue()}</span>,
  }),
  fileTableHelper.accessor('trafficRps', {
    header: 'Load',
    sortFn: 'basic',
    cell: (info) => (
      <span className="font-mono tabular-nums">{info.getValue().toLocaleString()} rps</span>
    ),
  }),
  fileTableHelper.accessor('hasClientReturn', {
    header: 'Closed-Loop',
    cell: (info) => (
      <Badge variant={info.getValue() ? 'outline' : 'secondary'} className="text-[10px]">
        {info.getValue() ? 'Verified' : 'Draft'}
      </Badge>
    ),
  }),
  fileTableHelper.accessor('updatedAt', {
    header: 'Updated',
    sortFn: 'basic',
    cell: (info) => (
      <span className="text-muted-foreground">{formatUpdatedAt(info.getValue())}</span>
    ),
  }),
  fileTableHelper.display({
    id: 'actions',
    header: '',
    cell: (info) => {
      const row = info.row.original
      return (
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            title="Duplicate"
            onClick={() => info.table.options.meta?.onDuplicateFile(row.id)}
          >
            <Copy className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={() => info.table.options.meta?.onOpenFile(row.id)}
            className="gap-1 text-[11px]"
          >
            Open
            <ArrowRight className="size-3" />
          </Button>
        </div>
      )
    },
  }),
])

function findNextUpModule(completedIds: string[]) {
  const completed = new Set(completedIds)
  for (const track of COURSE_TRACKS) {
    for (const mod of track.modules) {
      const archDone = completed.has(lessonKeyForArch(mod.architectureId))
      const dsDone = completed.has(lessonKeyForProblem(mod.problemId))
      if (!archDone || !dsDone) {
        return { track, mod }
      }
    }
  }
  return { track: COURSE_TRACKS[0], mod: COURSE_TRACKS[0].modules[0] }
}

/**
 * Interactive Course / Academy Homepage featuring structured curriculum tracks,
 * overall student progress, next-up interactive lab card, and personal sandbox notebooks.
 */
export function HomePage() {
  const {
    allFiles,
    folders,
    activeFile,
    completedLessonIds,
    openFileInStudio,
    handleDuplicateFile,
    createSampleAndOpen,
    openArchitectInStudio,
  } = useWorkspace()

  const [docView, setDocView] = useState<'cards' | 'table'>('cards')
  const [docSearch, setDocSearch] = useState('')
  const [docSorting, setDocSorting] = useState<SortingState>([
    { id: 'updatedAt', desc: true },
  ])

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds])
  const totalLessons = STARTER_PROMPTS.length + DS_PROBLEMS.length
  const completedCount = completedLessonIds.length
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0

  const starterById = useMemo(
    () => new Map(STARTER_PROMPTS.map((s) => [s.id, s])),
    [],
  )
  const problemById = useMemo(
    () => new Map(DS_PROBLEMS.map((p) => [p.id, p])),
    [],
  )

  // Pick next incomplete module for the "Resume Next Class" hero card
  const nextUpModule = findNextUpModule(completedLessonIds)

  const nextArch = starterById.get(nextUpModule.mod.architectureId)
  const nextProblem = problemById.get(nextUpModule.mod.problemId)

  const folderNameById = useMemo(
    () => new Map(folders.map((folder) => [folder.id, folder.name])),
    [folders],
  )

  const filteredFiles = useMemo(() => {
    const q = docSearch.trim().toLowerCase()
    const sorted = [...allFiles].sort((a, b) => b.updatedAt - a.updatedAt)
    if (!q) return sorted
    return sorted.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        (f.folderId && folderNameById.get(f.folderId)?.toLowerCase().includes(q)),
    )
  }, [allFiles, docSearch, folderNameById])

  const tableRows = useMemo<WorkspaceTableRow[]>(
    () =>
      allFiles.map((file) => ({
        id: file.id,
        name: file.name,
        folderName: file.folderId ? (folderNameById.get(file.folderId) ?? 'Root') : 'Root',
        nodeCount: file.nodes.length,
        edgeCount: file.edges.length,
        trafficRps: file.trafficRps,
        hasClientReturn: fileHasClientReturn(file),
        updatedAt: file.updatedAt,
      })),
    [allFiles, folderNameById],
  )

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
  })

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-16 px-4 py-8 md:px-8 md:py-12">
          {/* Online Academy Hero + Resume Learning Card */}
          <section className="academy-hero grid items-center gap-8 p-5 md:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
            <div className="space-y-5 lg:col-span-6">
              <Badge variant="outline" className="gap-1.5 border-primary/20 bg-primary/5 px-2.5 py-1 text-[11px] font-medium">
                <GraduationCap className="size-3.5 text-primary" />
                A hands-on systems engineering academy
              </Badge>

              <h1 className="academy-title font-heading text-foreground">
                Learn the systems behind the code.
              </h1>

              <p className="academy-copy text-muted-foreground">
                Build a clear mental model of distributed systems and data structures with guided
                lessons, runnable code, and visual, step-by-step experiments.
              </p>

              {/* Academy Metric Tiles */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl border border-border/80 bg-card/75 px-3.5 py-3 shadow-sm">
                  <div className="font-heading text-lg font-semibold tabular-nums text-foreground">
                    {COURSE_TRACKS.length} Courses
                  </div>
                  <div className="text-[11px] text-muted-foreground">Guided tracks</div>
                </div>
                <div className="rounded-xl border border-border/80 bg-card/75 px-3.5 py-3 shadow-sm">
                  <div className="font-heading text-lg font-semibold tabular-nums text-foreground">
                    {STARTER_PROMPTS.length} 3D Labs
                  </div>
                  <div className="text-[11px] text-muted-foreground">Traffic &amp; sharding</div>
                </div>
                <div className="rounded-xl border border-border/80 bg-card/75 px-3.5 py-3 shadow-sm">
                  <div className="font-heading text-lg font-semibold tabular-nums text-foreground">
                    {DS_PROBLEMS.length} Code Labs
                  </div>
                  <div className="text-[11px] text-muted-foreground">Step-by-step DS</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/samples">
                  <Button type="button" size="lg" className="gap-2">
                    <BookOpen className="size-4" />
                    Browse Course Catalog
                  </Button>
                </Link>
                <Link to="/data-structures" search={{ problem: nextUpModule.mod.problemId, mode: 'solution' }}>
                  <Button type="button" size="lg" variant="outline" className="gap-2">
                    <Code2 className="size-4 text-indigo-600 dark:text-indigo-400" />
                    Open Code Lab
                  </Button>
                </Link>
                <Button
                  type="button"
                  size="lg"
                  variant="ghost"
                  onClick={openArchitectInStudio}
                  className="gap-2"
                >
                  <Sparkles className="size-4 text-primary" />
                  <span>AI Tutor</span>
                </Button>
              </div>
            </div>

            {/* Right: Resume Next Class Card */}
            <div className="lg:col-span-6">
              <Card className="academy-hover-card overflow-hidden border-primary/15 shadow-md">
                {/* Course Progress Header */}
                <div className="space-y-2 border-b border-border/80 bg-muted/35 px-5 py-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">Your Academy Progress</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {completedCount} of {totalLessons} labs completed ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      style={{ width: `${Math.max(4, progressPct)}%` }}
                      className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                    />
                  </div>
                </div>

                {/* Isometric Classroom Preview Stage */}
                <div className="relative bg-gradient-to-br from-primary/10 via-muted/45 to-cyan-500/10 px-5 py-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-55 dark:opacity-25"
                    style={{
                      backgroundImage:
                        'linear-gradient(30deg, rgba(148,163,184,0.18) 1px, transparent 1px), linear-gradient(150deg, rgba(148,163,184,0.18) 1px, transparent 1px)',
                      backgroundSize: '34px 20px',
                    }}
                  />
                  <div className="relative grid grid-cols-3 items-center gap-2">
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-22 sm:w-26">
                        <IsometricNodeGraphic type="client" compact isActive />
                      </div>
                      <span className="rounded-full border border-border bg-card/95 px-2 py-0.5 font-mono text-[9.5px] font-medium text-foreground">
                        Client App
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-22 sm:w-26">
                        <IsometricNodeGraphic type="api_gateway" compact isSelected />
                      </div>
                      <span className="rounded-full border border-indigo-500/40 bg-card/95 px-2 py-0.5 font-mono text-[9.5px] font-medium text-foreground">
                        Gateway
                      </span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-22 sm:w-26">
                        <IsometricNodeGraphic type="cache" compact />
                      </div>
                      <span className="rounded-full border border-border bg-card/95 px-2 py-0.5 font-mono text-[9.5px] font-medium text-foreground">
                        LRU Cache
                      </span>
                    </div>
                  </div>
                </div>

                {/* Up Next Lesson Details */}
                <CardContent className="space-y-3 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary" className="text-[10px]">
                      Up Next · {nextUpModule.track.number}
                    </Badge>
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                      <Clock className="size-3" />
                      {nextUpModule.mod.minutes} min lesson
                    </span>
                  </div>
                  <div>
                    <h2 className="font-heading text-base font-semibold text-foreground">
                      {nextUpModule.mod.lessonTitle}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {nextProblem?.description}
                    </p>
                  </div>
                </CardContent>

                <CardFooter className="justify-between gap-2 border-t border-border/70 bg-muted/15 py-3">
                  {nextArch && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => createSampleAndOpen(nextArch.id, 'mid', nextArch.defaultRps)}
                      className="gap-1.5 text-xs"
                    >
                      <Layers className="size-3.5" />
                      <span>3D System Lab</span>
                    </Button>
                  )}
                  <Link
                    to="/data-structures"
                    search={{ problem: nextUpModule.mod.problemId, mode: 'solution' }}
                    className="ml-auto"
                  >
                    <Button type="button" size="sm" className="gap-1.5 text-xs">
                      <Play className="size-3.5" />
                      <span>Start Code Lesson</span>
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </div>
          </section>

          {/* Curriculum Courses Section (Styled Like Coursera / Frontend Masters Tracks) */}
          <section className="space-y-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="academy-section-title font-heading text-foreground">
                  Structured Learning Paths
                </h2>
                <p className="text-xs text-muted-foreground">
                  Follow guided courses combining distributed architecture labs with step-by-step
                  algorithm visualizations.
                </p>
              </div>
              <Link to="/samples">
                <Button type="button" size="sm" variant="ghost" className="gap-1.5 text-xs">
                  <span>View full syllabus</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {COURSE_TRACKS.map((track) => {
                const trackKeys = track.modules.flatMap((m) => [
                  lessonKeyForArch(m.architectureId),
                  lessonKeyForProblem(m.problemId),
                ])
                const uniqueKeys = Array.from(new Set(trackKeys))
                const trackDoneCount = uniqueKeys.filter((k) => completedSet.has(k)).length
                const trackPct = Math.round((trackDoneCount / uniqueKeys.length) * 100)

                return (
                  <Card key={track.id} className="academy-hover-card overflow-hidden pt-0">
                    <div className={cn('h-1.5 w-full', track.accentClass)} />
                    <CardHeader className="pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {track.number}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px]">
                            {track.level}
                          </Badge>
                        </div>
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-muted-foreground">
                          <Clock className="size-3" />
                          {track.durationLabel}
                        </span>
                      </div>
                      <CardTitle className="text-base">{track.title}</CardTitle>
                      <CardDescription className="text-xs leading-relaxed">
                        {track.subtitle}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-3">
                      {/* Syllabus Module List */}
                      <div className="divide-y divide-border/70 rounded-lg border border-border bg-muted/20">
                        {track.modules.map((mod, idx) => {
                          const arch = starterById.get(mod.architectureId)
                          const dsDone = completedSet.has(lessonKeyForProblem(mod.problemId))
                          const archDone = completedSet.has(lessonKeyForArch(mod.architectureId))
                          const bothDone = dsDone && archDone

                          return (
                            <div
                              key={`${track.id}_${mod.architectureId}_${mod.problemId}`}
                              className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <CheckCircle2
                                  className={cn(
                                    'size-3.5 shrink-0',
                                    bothDone
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-muted-foreground/40',
                                  )}
                                />
                                <span className="truncate text-xs font-medium text-foreground">
                                  {idx + 1}. {mod.lessonTitle}
                                </span>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5 pl-5 sm:pl-0">
                                {arch && (
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant={archDone ? 'secondary' : 'outline'}
                                    onClick={() =>
                                      createSampleAndOpen(arch.id, 'mid', arch.defaultRps)
                                    }
                                    className="h-6 gap-1 px-2 text-[10.5px]"
                                  >
                                    <Layers className="size-3" />
                                    3D Lab
                                  </Button>
                                )}
                                <Link
                                  to="/data-structures"
                                  search={{ problem: mod.problemId, mode: 'solution' }}
                                >
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant={dsDone ? 'secondary' : 'outline'}
                                    className="h-6 gap-1 px-2 text-[10.5px]"
                                  >
                                    <Code2 className="size-3" />
                                    Code Lab
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </CardContent>

                    <CardFooter className="mt-auto justify-between gap-3 border-t border-border/70 bg-muted/15 py-2.5">
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        Progress: {trackDoneCount}/{uniqueKeys.length} labs ({trackPct}%)
                      </span>
                      <Link to="/samples" search={{ tab: 'paired' }}>
                        <Button type="button" size="xs" variant="ghost" className="gap-1 text-xs">
                          <span>Open Syllabus</span>
                          <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          </section>

          <Separator />

          {/* Personal Lab Notebooks / Saved Sandboxes */}
          <section className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="academy-section-title font-heading text-foreground">
                  My Sandbox Notebooks
                </h2>
                <p className="text-xs text-muted-foreground">
                  Personal architecture files saved in your workspace ({allFiles.length}{' '}
                  {allFiles.length === 1 ? 'file' : 'files'}).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-48 sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Filter notebooks..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>

                <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={docView === 'cards' ? 'secondary' : 'ghost'}
                    onClick={() => setDocView('cards')}
                    aria-label="Cards view"
                    className="size-7"
                  >
                    <LayoutGrid className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={docView === 'table' ? 'secondary' : 'ghost'}
                    onClick={() => setDocView('table')}
                    aria-label="Table view"
                    className="size-7"
                  >
                    <Table2 className="size-3.5" />
                  </Button>
                </div>

                <Link to="/new">
                  <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                    <FilePlus2 className="size-3.5" />
                    New Sandbox
                  </Button>
                </Link>
              </div>
            </div>

            {docView === 'table' ? (
              <Card className="overflow-hidden p-0">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold text-muted-foreground">
                      {workspaceTable.getHeaderGroups().map((group) => (
                        <tr key={group.id}>
                          {group.headers.map((header) => {
                            const canSort = header.column.getCanSort()
                            const sorted = header.column.getIsSorted()
                            return (
                              <th key={header.id} className="px-4 py-2.5 whitespace-nowrap">
                                {header.isPlaceholder ? null : canSort ? (
                                  <button
                                    type="button"
                                    onClick={header.column.getToggleSortingHandler()}
                                    className="inline-flex items-center gap-1 hover:text-foreground"
                                  >
                                    <workspaceTable.FlexRender header={header} />
                                    {sorted === 'asc' ? (
                                      <ArrowUp className="size-3" />
                                    ) : sorted === 'desc' ? (
                                      <ArrowDown className="size-3" />
                                    ) : (
                                      <ArrowUpDown className="size-3 opacity-40" />
                                    )}
                                  </button>
                                ) : (
                                  <workspaceTable.FlexRender header={header} />
                                )}
                              </th>
                            )
                          })}
                        </tr>
                      ))}
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {workspaceTable.getRowModel().rows.map((row) => (
                        <tr key={row.id} className="transition-colors hover:bg-muted/30">
                          {row.getAllCells().map((cell) => (
                            <td key={cell.id} className="px-4 py-3 align-middle">
                              <workspaceTable.FlexRender cell={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            ) : (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFiles.slice(0, 6).map((file) => {
                  const isCurrent = file.id === activeFile.id
                  const folderName = file.folderId ? folderNameById.get(file.folderId) : null
                  return (
                    <Card
                      key={file.id}
                      size="sm"
                      className="academy-hover-card"
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {isCurrent && (
                              <Badge variant="default" className="h-4 px-1.5 text-[9px]">
                                Active
                              </Badge>
                            )}
                            {folderName && (
                              <Badge variant="outline" className="h-4 gap-1 px-1.5 text-[9px]">
                                <FolderOpen className="size-2.5" />
                                {folderName}
                              </Badge>
                            )}
                          </div>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatUpdatedAt(file.updatedAt)}
                          </span>
                        </div>
                        <CardTitle className="truncate text-sm">{file.name}</CardTitle>
                        <CardDescription className="line-clamp-2 min-h-8 text-xs">
                          {file.summary ||
                            file.prompt ||
                            'Blank lab ready for system blocks and simulation.'}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1">
                          {file.nodes.slice(0, 4).map((node) => (
                            <span
                              key={node.id}
                              title={MODULE_MAP[node.type]?.label ?? node.name}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] text-foreground/85"
                            >
                              <ModuleSvgIcon type={node.type} className="size-3" />
                              <span className="max-w-20 truncate">{node.name}</span>
                            </span>
                          ))}
                          {file.nodes.length > 4 && (
                            <Badge variant="secondary" className="h-5 px-1.5 font-mono text-[9px]">
                              +{file.nodes.length - 4}
                            </Badge>
                          )}
                        </div>
                      </CardContent>

                      <CardFooter className="mt-auto justify-between gap-2 border-t border-border/70 py-2.5">
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {file.nodes.length} nodes · {file.trafficRps.toLocaleString()} rps
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            title="Duplicate notebook"
                            onClick={() => handleDuplicateFile(file.id)}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() => openFileInStudio(file.id)}
                            className="gap-1 px-2.5 text-[11px]"
                          >
                            <span>Open</span>
                            <ArrowRight className="size-3" />
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  )
                })}

                <Link
                  to="/new"
                  className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center transition-colors hover:border-primary/60 hover:bg-muted/40"
                >
                  <div className="flex size-10 items-center justify-center rounded-full border border-border bg-background">
                    <FilePlus2 className="size-5 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">Create New Sandbox</span>
                  <span className="max-w-52 text-xs text-muted-foreground">
                    Blank 3D canvas, AI Tutor generation, or JSON import.
                  </span>
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Academy Footer */}
        <footer className="border-t border-border/80 bg-card/40">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center md:px-8">
            <div className="flex items-center gap-2.5">
              <BrandLogo className="size-5" />
              <span className="font-medium text-foreground">SysDSA Academy</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">
                Interactive System Architecture &amp; Data Structures Learning Lab
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/" className="hover:text-foreground">
                Curriculum
              </Link>
              <Link to="/samples" className="hover:text-foreground">
                Courses &amp; Labs
              </Link>
              <Link to="/data-structures" className="hover:text-foreground">
                Code Lab
              </Link>
              <Link to="/studio" className="hover:text-foreground">
                3D Lab
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}
