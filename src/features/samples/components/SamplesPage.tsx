import { useMemo, useState } from 'react'
import { Link, useSearch } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Box,
  CheckCircle2,
  Circle,
  Code2,
  Eye,
  GraduationCap,
  Layers,
  LayoutGrid,
  Search,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  buildSampleArchitecturePreview,
  type SampleCategory,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import type {
  DSProblem,
  DifficultyLevel,
  ProblemTopic,
} from '@/features/data-structures/types'
import { AppTopNav } from '@/features/home/components/AppTopNav'
import {
  lessonKeyForArch,
  lessonKeyForProblem,
} from '@/features/learning/curriculum'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import { useSamplePreviewsQuery } from '@/features/workspace/queries/useWorkspaceQueries'
import type { DesignDetailLevel } from '@/types/design'
import { cn } from 'cn'

export type SamplesTab = 'paired' | 'problems' | 'architectures'

const PROBLEM_TOPICS: Array<'All' | ProblemTopic> = [
  'All',
  'Arrays & Hashing',
  'Two Pointers',
  'Sliding Window',
  'Stack & Queue',
  'Binary Search',
  'Linked List',
  'Trees',
  'Graphs',
]

const SAMPLE_CATEGORIES: Array<'All' | SampleCategory> = [
  'All',
  'Social & Realtime',
  'Cloud & Infrastructure',
  'AI & Automation',
  'Commerce & FinTech',
  'Media & Streaming',
]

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

const problemTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  tableMeta: {} as {
    completedSet: Set<string>
    onToggleDone: (lessonKey: string) => void
  },
})

const problemTableHelper = createColumnHelper<typeof problemTableFeatures, DSProblem>()

const problemTableColumns = problemTableHelper.columns([
  problemTableHelper.display({
    id: 'status',
    header: 'Done',
    cell: (info) => {
      const p = info.row.original
      const key = lessonKeyForProblem(p.id)
      const done = info.table.options.meta?.completedSet.has(key) ?? false
      return (
        <button
          type="button"
          onClick={() => info.table.options.meta?.onToggleDone(key)}
          aria-label={`Mark ${p.title} complete`}
          className="flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          {done ? (
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Circle className="size-4" />
          )}
        </button>
      )
    },
  }),
  problemTableHelper.accessor('lcNumber', {
    header: '#',
    sortFn: 'basic',
    cell: (info) => (
      <span className="font-mono text-xs text-muted-foreground">LC {info.getValue()}</span>
    ),
  }),
  problemTableHelper.accessor('title', {
    header: 'Problem',
    cell: (info) => {
      const p = info.row.original
      return (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              to="/data-structures"
              search={{ problem: p.id, mode: 'solution' }}
              className="font-medium text-foreground hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
            >
              {p.title}
            </Link>
            {p.pairedArchitectureTitle && (
              <Badge variant="outline" className="h-4 px-1.5 text-[9px]">
                {p.pairedArchitectureTitle}
              </Badge>
            )}
          </div>
          <div className="max-w-md truncate text-[11px] text-muted-foreground">
            {p.description}
          </div>
        </div>
      )
    },
  }),
  problemTableHelper.accessor('topic', {
    header: 'Topic',
    cell: (info) => (
      <Badge variant="secondary" className="whitespace-nowrap text-[10px]">
        {info.getValue()}
      </Badge>
    ),
  }),
  problemTableHelper.accessor('difficulty', {
    header: 'Difficulty',
    cell: (info) => (
      <Badge variant="outline" className={cn('text-[10px]', difficultyBadgeClass(info.getValue()))}>
        {info.getValue()}
      </Badge>
    ),
  }),
  problemTableHelper.accessor('timeComplexity', {
    header: 'Complexity',
    cell: (info) => (
      <span className="font-mono text-[11px] whitespace-nowrap text-muted-foreground">
        {info.getValue()}
      </span>
    ),
  }),
  problemTableHelper.display({
    id: 'actions',
    header: '',
    cell: (info) => {
      const p = info.row.original
      return (
        <div className="flex items-center justify-end gap-1.5">
          <Link to="/data-structures" search={{ problem: p.id, mode: 'starter' }}>
            <Button type="button" size="xs" variant="ghost" className="text-[11px]">
              Starter
            </Button>
          </Link>
          <Link to="/data-structures" search={{ problem: p.id, mode: 'solution' }}>
            <Button type="button" size="xs" variant="outline" className="gap-1 text-[11px]">
              Visualize
              <ArrowRight className="size-3" />
            </Button>
          </Link>
        </div>
      )
    },
  }),
])

/**
 * Academy Course Catalog & LeetCode + System Architecture Question Bank.
 */
export function SamplesPage() {
  const searchParams = useSearch({ strict: false }) as { tab?: SamplesTab }
  const initialTab: SamplesTab =
    searchParams.tab === 'problems' ||
    searchParams.tab === 'architectures' ||
    searchParams.tab === 'paired'
      ? searchParams.tab
      : 'paired'

  const {
    completedLessonIds,
    toggleLessonComplete,
    markLessonComplete,
    createSampleAndOpen,
  } = useWorkspace()

  const [activeTab, setActiveTab] = useState<SamplesTab>(initialTab)
  const [searchQuery, setSearchQuery] = useState('')
  const [problemView, setProblemView] = useState<'table' | 'cards'>('table')
  const [problemSorting, setProblemSorting] = useState<SortingState>([])
  const [selectedTopic, setSelectedTopic] = useState<'All' | ProblemTopic>('All')
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | DifficultyLevel>('All')
  const [selectedCategory, setSelectedCategory] = useState<'All' | SampleCategory>('All')
  const [sampleDetailLevel, setSampleDetailLevel] = useState<DesignDetailLevel>('mid')
  const [inspectedSample, setInspectedSample] = useState<StarterPromptIdea | null>(null)

  const { data: sampleEntries = [] } = useSamplePreviewsQuery(sampleDetailLevel)
  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds])

  const totalLabs = sampleEntries.length + DS_PROBLEMS.length
  const completedCount = completedLessonIds.length
  const progressPct = totalLabs > 0 ? Math.round((completedCount / totalLabs) * 100) : 0

  const problemById = useMemo(
    () => new Map(DS_PROBLEMS.map((problem) => [problem.id, problem])),
    [],
  )

  const pairedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sampleEntries
      .map((entry) => ({
        ...entry,
        problem: entry.starter.pairedProblemId
          ? problemById.get(entry.starter.pairedProblemId)
          : undefined,
      }))
      .filter((item): item is typeof item & { problem: DSProblem } => Boolean(item.problem))
      .filter((item) => {
        if (!q) return true
        return (
          item.starter.title.toLowerCase().includes(q) ||
          item.starter.tagline.toLowerCase().includes(q) ||
          item.problem.title.toLowerCase().includes(q) ||
          item.problem.topic.toLowerCase().includes(q) ||
          `#${item.problem.lcNumber}`.includes(q)
        )
      })
  }, [sampleEntries, problemById, searchQuery])

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return DS_PROBLEMS.filter((problem) => {
      if (selectedTopic !== 'All' && problem.topic !== selectedTopic) return false
      if (selectedDifficulty !== 'All' && problem.difficulty !== selectedDifficulty) return false
      if (!q) return true
      return (
        problem.title.toLowerCase().includes(q) ||
        problem.description.toLowerCase().includes(q) ||
        problem.topic.toLowerCase().includes(q) ||
        String(problem.lcNumber).includes(q) ||
        (problem.pairedArchitectureTitle?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [searchQuery, selectedTopic, selectedDifficulty])

  const problemTable = useTable({
    features: problemTableFeatures,
    columns: problemTableColumns,
    data: filteredProblems,
    state: {
      sorting: problemSorting,
    },
    onSortingChange: setProblemSorting,
    meta: {
      completedSet,
      onToggleDone: toggleLessonComplete,
    },
  })

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sampleEntries.filter(({ starter }) => {
      if (selectedCategory !== 'All' && starter.category !== selectedCategory) return false
      if (!q) return true
      return (
        starter.title.toLowerCase().includes(q) ||
        starter.tagline.toLowerCase().includes(q) ||
        starter.category.toLowerCase().includes(q) ||
        starter.prompt.toLowerCase().includes(q) ||
        starter.tags.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [sampleEntries, searchQuery, selectedCategory])

  const inspectedPreview = useMemo(() => {
    if (!inspectedSample) return null
    return buildSampleArchitecturePreview(inspectedSample.id, sampleDetailLevel)
  }, [inspectedSample, sampleDetailLevel])

  const openArchLab = (starterId: string, defaultRps: number) => {
    markLessonComplete(lessonKeyForArch(starterId))
    createSampleAndOpen(starterId, sampleDetailLevel, defaultRps)
  }

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-10 px-4 py-8 md:px-8 md:py-10">
          {/* Course Catalog Header + Progress Bar */}
          <section className="academy-hero p-5 md:p-7">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <Badge variant="outline" className="gap-1.5 border-primary/20 bg-primary/5 text-[11px] font-medium">
                  <GraduationCap className="size-3.5 text-primary" />
                  Your learning library
                </Badge>
                <h1 className="academy-title font-heading text-foreground">
                  Explore. Practice. Understand.
                </h1>
                <p className="academy-copy text-muted-foreground">
                  Choose a guided pairing, sharpen your algorithm skills, or explore a production
                  architecture blueprint.
                </p>
              </div>

              <div className="w-full shrink-0 space-y-2.5 rounded-2xl border border-border/80 bg-card/85 p-4 shadow-sm lg:w-80">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">Syllabus Completion</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {completedCount}/{totalLabs} ({progressPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    style={{ width: `${Math.max(4, progressPct)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-primary to-cyan-500 transition-all"
                  />
                </div>
                <div className="relative pt-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search LC #146, Two Sum, BST, AWS..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Segmented Catalog Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(next) => {
              if (next === 'paired' || next === 'problems' || next === 'architectures') {
                setActiveTab(next)
              }
            }}
          className="academy-tabs space-y-6"
          >
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="paired" className="gap-1.5 text-xs">
                <ArrowLeftRight className="size-3.5" />
                <span>Combined Classes ({pairedTracks.length})</span>
              </TabsTrigger>
              <TabsTrigger value="problems" className="gap-1.5 text-xs">
                <Code2 className="size-3.5" />
                <span>LeetCode Problems ({DS_PROBLEMS.length})</span>
              </TabsTrigger>
              <TabsTrigger value="architectures" className="gap-1.5 text-xs">
                <Box className="size-3.5" />
                <span>3D Architecture Labs ({sampleEntries.length})</span>
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: COMBINED SYSTEM + DS CLASSES */}
            <TabsContent value="paired" className="space-y-4">
              <div className="grid gap-5">
                {pairedTracks.map(({ starter, preview, problem }, index) => {
                  const archKey = lessonKeyForArch(starter.id)
                  const dsKey = lessonKeyForProblem(problem.id)
                  const archDone = completedSet.has(archKey)
                  const dsDone = completedSet.has(dsKey)

                  return (
                    <Card key={`${starter.id}_${problem.id}`} className="academy-hover-card overflow-hidden p-0">
                      <div className="flex items-center justify-between border-b border-border/80 bg-muted/30 px-5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            Module {String(index + 1).padStart(2, '0')}
                          </Badge>
                          <span className="font-semibold text-foreground">
                            {starter.title} + LC #{problem.lcNumber}
                          </span>
                        </div>
                        <Badge
                          variant={archDone && dsDone ? 'default' : 'secondary'}
                          className="text-[10px]"
                        >
                          {archDone && dsDone
                            ? 'Module Complete'
                            : archDone || dsDone
                              ? '1 / 2 Labs Done'
                              : 'Not Started'}
                        </Badge>
                      </div>

                      <div className="grid divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0">
                        <div className="flex flex-col justify-between gap-4 p-5 lg:col-span-6">
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="secondary" className="gap-1 text-[10px]">
                                <Layers className="size-3" />
                                Part A · 3D Architecture
                              </Badge>
                              <button
                                type="button"
                                onClick={() => toggleLessonComplete(archKey)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                              >
                                {archDone ? (
                                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="size-3.5" />
                                )}
                                <span>{archDone ? 'Completed' : 'Mark done'}</span>
                              </button>
                            </div>
                            <h3 className="font-heading text-base font-semibold text-foreground">
                              {starter.title}
                            </h3>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {starter.tagline}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {(preview?.nodes ?? []).slice(0, 6).map((node) => (
                                <span
                                  key={node.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/35 px-1.5 py-0.5 text-[10px]"
                                >
                                  <ModuleSvgIcon type={node.type} className="size-3" />
                                  <span>{node.name}</span>
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                            <span className="font-mono text-[10.5px] text-muted-foreground">
                              {starter.defaultRps.toLocaleString()} rps load target
                            </span>
                            <Button
                              type="button"
                              size="xs"
                              onClick={() => openArchLab(starter.id, starter.defaultRps)}
                              className="gap-1 text-xs"
                            >
                              <span>Launch 3D Lab</span>
                              <ArrowRight className="size-3" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-col justify-between gap-4 bg-muted/15 p-5 lg:col-span-6">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <Badge variant="outline" className="gap-1 text-[10px]">
                                  <Code2 className="size-3 text-indigo-600 dark:text-indigo-400" />
                                  LC #{problem.lcNumber} · {problem.topic}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    'text-[10px]',
                                    difficultyBadgeClass(problem.difficulty),
                                  )}
                                >
                                  {problem.difficulty}
                                </Badge>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleLessonComplete(dsKey)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                              >
                                {dsDone ? (
                                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="size-3.5" />
                                )}
                                <span>{dsDone ? 'Completed' : 'Mark done'}</span>
                              </button>
                            </div>
                            <h3 className="font-heading text-base font-semibold text-foreground">
                              {problem.title}
                            </h3>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {starter.pairedProblemWhy || problem.description}
                            </p>
                            <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                              <Badge variant="secondary">Time: {problem.timeComplexity}</Badge>
                              <Badge variant="secondary">Space: {problem.spaceComplexity}</Badge>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                            <Link
                              to="/data-structures"
                              search={{ problem: problem.id, mode: 'starter' }}
                            >
                              <Button type="button" size="xs" variant="ghost" className="text-xs">
                                Practice Starter
                              </Button>
                            </Link>
                            <Link
                              to="/data-structures"
                              search={{ problem: problem.id, mode: 'solution' }}
                            >
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                className="gap-1 text-xs"
                              >
                                <span>Open Code Lesson</span>
                                <ArrowRight className="size-3" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            {/* TAB 2: LEETCODE PROBLEMS BANK */}
            <TabsContent value="problems" className="space-y-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {PROBLEM_TOPICS.map((topic) => (
                    <Button
                      key={topic}
                      type="button"
                      size="xs"
                      variant={selectedTopic === topic ? 'secondary' : 'outline'}
                      onClick={() => setSelectedTopic(topic)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {topic}
                    </Button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    {(['All', 'Easy', 'Medium'] as const).map((diff) => (
                      <Button
                        key={diff}
                        type="button"
                        size="xs"
                        variant={selectedDifficulty === diff ? 'secondary' : 'outline'}
                        onClick={() => setSelectedDifficulty(diff)}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        {diff}
                      </Button>
                    ))}
                  </div>

                  <div className="flex items-center rounded-md border border-border bg-muted/40 p-0.5">
                    <Button
                      type="button"
                      size="icon-xs"
                      variant={problemView === 'table' ? 'secondary' : 'ghost'}
                      onClick={() => setProblemView('table')}
                      aria-label="Table view"
                      className="size-7"
                    >
                      <Table2 className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon-xs"
                      variant={problemView === 'cards' ? 'secondary' : 'ghost'}
                      onClick={() => setProblemView('cards')}
                      aria-label="Cards view"
                      className="size-7"
                    >
                      <LayoutGrid className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </div>

              {problemView === 'table' ? (
                <Card className="overflow-hidden p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold text-muted-foreground">
                        {problemTable.getHeaderGroups().map((group) => (
                          <tr key={group.id}>
                            {group.headers.map((header) => {
                              const canSort = header.column.getCanSort()
                              const sorted = header.column.getIsSorted()
                              return (
                                <th key={header.id} className="px-3.5 py-2.5 whitespace-nowrap">
                                  {header.isPlaceholder ? null : canSort ? (
                                    <button
                                      type="button"
                                      onClick={header.column.getToggleSortingHandler()}
                                      className="inline-flex items-center gap-1 hover:text-foreground"
                                    >
                                      <problemTable.FlexRender header={header} />
                                      {sorted === 'asc' ? (
                                        <ArrowUp className="size-3" />
                                      ) : sorted === 'desc' ? (
                                        <ArrowDown className="size-3" />
                                      ) : (
                                        <ArrowUpDown className="size-3 opacity-40" />
                                      )}
                                    </button>
                                  ) : (
                                    <problemTable.FlexRender header={header} />
                                  )}
                                </th>
                              )
                            })}
                          </tr>
                        ))}
                      </thead>
                      <tbody className="divide-y divide-border/70">
                        {problemTable.getRowModel().rows.map((row) => (
                          <tr key={row.id} className="transition-colors hover:bg-muted/30">
                            {row.getAllCells().map((cell) => (
                              <td key={cell.id} className="px-3.5 py-2.5 align-middle">
                                <problemTable.FlexRender cell={cell} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredProblems.map((problem) => {
                    const key = lessonKeyForProblem(problem.id)
                    const isDone = completedSet.has(key)

                    return (
                      <Card
                        key={problem.id}
                        className="academy-hover-card"
                      >
                        <CardHeader>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-mono text-[10px]">
                                LC #{problem.lcNumber}
                              </Badge>
                              <Badge variant="secondary" className="text-[10px]">
                                {problem.topic}
                              </Badge>
                              <Badge
                                variant="outline"
                                className={cn('text-[10px]', difficultyBadgeClass(problem.difficulty))}
                              >
                                {problem.difficulty}
                              </Badge>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleLessonComplete(key)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                            >
                              {isDone ? (
                                <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="size-3.5" />
                              )}
                              <span>{isDone ? 'Completed' : 'Mark done'}</span>
                            </button>
                          </div>
                          <CardTitle className="text-base">{problem.title}</CardTitle>
                          <CardDescription className="text-xs leading-relaxed">
                            {problem.description}
                          </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-2.5">
                          <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                            <Badge variant="outline">Time: {problem.timeComplexity}</Badge>
                            <Badge variant="outline">Space: {problem.spaceComplexity}</Badge>
                          </div>
                          <div className="space-y-1 rounded-lg border border-border bg-muted/25 p-2.5 font-mono text-[10.5px]">
                            <div className="text-muted-foreground">
                              <span className="font-semibold text-foreground/85">In: </span>
                              {problem.exampleInput}
                            </div>
                            <div className="text-muted-foreground">
                              <span className="font-semibold text-foreground/85">Out: </span>
                              {problem.exampleOutput}
                            </div>
                          </div>

                          {problem.pairedArchitectureTitle && problem.pairedArchitectureId && (
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background px-2.5 py-1.5 text-[11px]">
                              <span className="truncate text-muted-foreground">
                                System class:{' '}
                                <span className="font-medium text-foreground">
                                  {problem.pairedArchitectureTitle}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => openArchLab(problem.pairedArchitectureId!, 15000)}
                                className="shrink-0 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                              >
                                Open 3D Lab
                              </button>
                            </div>
                          )}
                        </CardContent>

                        <CardFooter className="mt-auto justify-between gap-2 border-t border-border/70 py-3">
                          <Link
                            to="/data-structures"
                            search={{ problem: problem.id, mode: 'starter' }}
                          >
                            <Button type="button" size="xs" variant="ghost" className="text-xs">
                              Practice Starter
                            </Button>
                          </Link>
                          <Link
                            to="/data-structures"
                            search={{ problem: problem.id, mode: 'solution' }}
                          >
                            <Button type="button" size="sm" className="gap-1.5 text-xs">
                              <span>Launch Code Lab</span>
                              <ArrowRight className="size-3.5" />
                            </Button>
                          </Link>
                        </CardFooter>
                      </Card>
                    )
                  })}
                </div>
              )}
            </TabsContent>

            {/* TAB 3: 3D SYSTEM ARCHITECTURE LABS */}
            <TabsContent value="architectures" className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_CATEGORIES.map((category) => (
                    <Button
                      key={category}
                      type="button"
                      size="xs"
                      variant={selectedCategory === category ? 'secondary' : 'outline'}
                      onClick={() => setSelectedCategory(category)}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      {category}
                    </Button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Depth:</span>
                  <ToggleGroup
                    variant="outline"
                    size="sm"
                    spacing={0}
                    value={[sampleDetailLevel]}
                    onValueChange={(vals) => {
                      const next = vals[vals.length - 1] as DesignDetailLevel | undefined
                      if (next) setSampleDetailLevel(next)
                    }}
                  >
                    {(['low', 'mid', 'high'] as const).map((lvl) => (
                      <ToggleGroupItem key={lvl} value={lvl} className="h-7 px-2.5 text-[11px]">
                        {DETAIL_LEVEL_META[lvl].label}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {filteredSamples.map(({ starter, preview }, idx) => {
                  const previewNodes = preview?.nodes ?? []
                  const key = lessonKeyForArch(starter.id)
                  const isDone = completedSet.has(key)

                  return (
                    <Card
                      key={starter.id}
                      className="academy-hover-card"
                    >
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="font-mono text-[10px]">
                              Lab {String(idx + 1).padStart(2, '0')}
                            </Badge>
                            <Badge variant="secondary" className="text-[10px]">
                              {starter.category}
                            </Badge>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleLessonComplete(key)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            {isDone ? (
                              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="size-3.5" />
                            )}
                            <span>{isDone ? 'Completed' : 'Mark done'}</span>
                          </button>
                        </div>
                        <CardTitle className="text-base">{starter.title}</CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {starter.tagline}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3">
                        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-muted/30 p-2.5">
                          {previewNodes.map((node, index) => (
                            <div key={node.id} className="flex items-center gap-1">
                              <span
                                title={MODULE_MAP[node.type]?.label ?? node.name}
                                className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-background px-1.5 py-0.5 text-[10px] font-medium text-foreground"
                              >
                                <ModuleSvgIcon type={node.type} className="size-3" />
                                <span>{node.name}</span>
                              </span>
                              {index < previewNodes.length - 1 && (
                                <span className="text-[10px] text-muted-foreground">→</span>
                              )}
                            </div>
                          ))}
                        </div>

                        {preview?.clientOutput && (
                          <div className="rounded-lg border border-border/80 bg-background px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-semibold text-foreground/90">
                              <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
                              Client receives:{' '}
                            </span>
                            {preview.clientOutput}
                          </div>
                        )}

                        {starter.pairedProblemId && starter.pairedProblemTitle && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/20 px-2.5 py-1.5 text-[11px]">
                            <span className="truncate text-muted-foreground">
                              Core DS:{' '}
                              <span className="font-medium text-foreground">
                                {starter.pairedProblemTitle}
                              </span>
                            </span>
                            <Link
                              to="/data-structures"
                              search={{ problem: starter.pairedProblemId, mode: 'solution' }}
                              className="shrink-0 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                              Code Lab
                            </Link>
                          </div>
                        )}
                      </CardContent>

                      <CardFooter className="mt-auto justify-between gap-2 border-t border-border/70 py-3">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => setInspectedSample(starter)}
                          className="gap-1.5 px-2 text-xs"
                        >
                          <Eye className="size-3.5" />
                          Lesson Notes
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openArchLab(starter.id, starter.defaultRps)}
                          className="gap-1.5 text-xs"
                        >
                          <span>Launch 3D Lab</span>
                          <ArrowRight className="size-3.5" />
                        </Button>
                      </CardFooter>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Architecture Lesson Notes Dialog */}
      <Dialog
        open={inspectedSample !== null}
        onOpenChange={(open) => {
          if (!open) setInspectedSample(null)
        }}
      >
        <DialogContent className="max-w-lg">
          {inspectedSample && inspectedPreview && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-[10px]">
                    {inspectedSample.category}
                  </Badge>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {DETAIL_LEVEL_META[sampleDetailLevel].label}
                  </Badge>
                </div>
                <DialogTitle>{inspectedSample.title}</DialogTitle>
                <DialogDescription>{inspectedSample.tagline}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground">Request &amp; Response Flow</span>
                  <ol className="space-y-1.5">
                    {inspectedPreview.flow.map((step, idx) => (
                      <li key={step} className="flex items-start gap-2 text-muted-foreground">
                        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-semibold text-foreground">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {inspectedPreview.clientOutput && (
                  <div className="rounded-lg border border-border bg-muted/40 p-3">
                    <span className="font-semibold text-foreground">What Client Device Sees</span>
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      {inspectedPreview.clientOutput}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="font-semibold text-foreground">
                    Included Modules ({inspectedPreview.nodes.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectedPreview.nodes.map((node) => (
                      <Badge key={node.id} variant="outline" className="gap-1 py-0.5 text-[10px]">
                        <ModuleSvgIcon type={node.type} className="size-3" />
                        {node.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setInspectedSample(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    const target = inspectedSample
                    setInspectedSample(null)
                    openArchLab(target.id, target.defaultRps)
                  }}
                  className="gap-1.5"
                >
                  <span>Open in 3D Lab</span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
