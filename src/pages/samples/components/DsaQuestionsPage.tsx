import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Circle,
  Code2,
  LayoutGrid,
  Search,
  Table2,
  X,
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
import { Button, buttonVariants } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DS_PROBLEMS } from '@/features/data-structures/lib/presets'
import type {
  DSProblem,
  DifficultyLevel,
  ProblemTopic,
} from '@/features/data-structures/types'
import { DsaProblemContextMenu } from '@/features/layout/components/AcademyContextMenus'
import { AcademyFooter } from '@/features/layout/components/AcademyFooter'
import { AppTopNav } from '@/features/layout/components/AppTopNav'
import { lessonKeyForProblem } from '@/features/learning/curriculum'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import { cn } from 'cn'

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
          className="flex items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          {done ? (
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <Circle className="size-4" aria-hidden="true" />
          )}
        </button>
      )
    },
  }),
  problemTableHelper.accessor('lcNumber', {
    header: '#',
    sortFn: 'basic',
    cell: (info) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        LC {info.getValue()}
      </span>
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
              to="/editor"
              search={{ problem: p.id, mode: 'solution' }}
              className="font-semibold text-foreground hover:underline"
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
          <Link to="/editor" search={{ problem: p.id, mode: 'starter' }} className={cn(buttonVariants({ variant: 'ghost', size: 'xs', className: 'text-[11px]' }))}>
            Starter
          </Link>
          <Link to="/editor" search={{ problem: p.id, mode: 'solution' }} className={cn(buttonVariants({ variant: 'outline', size: 'xs', className: 'gap-1 text-[11px]' }))}>
            Solve
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      )
    },
  }),
])

/**
 * Dedicated DSA Questions Bank page (`/dsa`).
 */
export function DsaQuestionsPage() {
  const navigate = useNavigate()
  const {
    completedLessonIds,
    toggleLessonComplete,
    createSampleAndOpen,
  } = useWorkspace()

  const [searchQuery, setSearchQuery] = useState('')
  const [problemView, setProblemView] = useState<'table' | 'cards'>('table')
  const [problemSorting, setProblemSorting] = useState<SortingState>([])
  const [selectedTopic, setSelectedTopic] = useState<'All' | ProblemTopic>('All')
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | DifficultyLevel>('All')

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds])
  const completedCount = DS_PROBLEMS.filter((p) =>
    completedSet.has(lessonKeyForProblem(p.id)),
  ).length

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

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-8 px-4 py-8 md:px-8 md:py-10">
          {/* Header */}
          <section className="academy-hero flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between md:p-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-[10.5px] font-medium tracking-wider text-muted-foreground uppercase">
                <Code2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                DSA Practice · {DS_PROBLEMS.length} Questions ({completedCount} solved)
              </div>
              <h1 className="academy-title font-heading text-foreground">
                Data Structures &amp; Algorithms
              </h1>
              <p className="academy-copy text-muted-foreground">
                Pick a LeetCode problem by topic or difficulty, write JavaScript in the live Code
                Lab, and measure time &amp; space efficiency automatically.
              </p>
            </div>

            <Link to="/editor" className={cn(buttonVariants({ size: 'sm', className: 'shrink-0 gap-1.5 text-xs' }))}>
              <Code2 className="size-3.5" aria-hidden="true" />
              Open Code Lab
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </section>

          {/* Filter Toolbar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:w-80">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label="Search DSA questions"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search LC #146, Two Sum, BST..."
                  className="h-8.5 pr-8 pl-9 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  {(['All', 'Easy', 'Medium', 'Hard'] as const).map((diff) => (
                    <Button
                      key={diff}
                      type="button"
                      size="xs"
                      variant={selectedDifficulty === diff ? 'secondary' : 'outline'}
                      aria-pressed={selectedDifficulty === diff}
                      onClick={() => setSelectedDifficulty(diff)}
                      className="h-7.5 px-2.5 text-[11px]"
                    >
                      {diff}
                    </Button>
                  ))}
                </div>

                <div className="flex items-center rounded-lg border border-border bg-muted/60 p-0.5">
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={problemView === 'table' ? 'secondary' : 'ghost'}
                    onClick={() => setProblemView('table')}
                    aria-label="Table view"
                    aria-pressed={problemView === 'table'}
                    className="size-7.5"
                  >
                    <Table2 className="size-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-xs"
                    variant={problemView === 'cards' ? 'secondary' : 'ghost'}
                    onClick={() => setProblemView('cards')}
                    aria-label="Cards view"
                    aria-pressed={problemView === 'cards'}
                    className="size-7.5"
                  >
                    <LayoutGrid className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
              {PROBLEM_TOPICS.map((topic) => (
                <Button
                  key={topic}
                  type="button"
                  size="xs"
                  variant={selectedTopic === topic ? 'default' : 'outline'}
                  aria-pressed={selectedTopic === topic}
                  onClick={() => setSelectedTopic(topic)}
                  className="h-7 px-2.5 text-[11px]"
                >
                  {topic}
                </Button>
              ))}
            </div>
          </div>

          {/* Problems Table / Grid */}
          {filteredProblems.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-10 text-center">
              <p className="text-sm font-semibold text-foreground">
                No matching DSA questions
              </p>
              <p className="text-xs text-muted-foreground">
                Adjust your topic, difficulty, or search filter.
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedTopic('All')
                  setSelectedDifficulty('All')
                }}
                className="mt-1"
              >
                Reset filters
              </Button>
            </Card>
          ) : problemView === 'table' ? (
            <Card className="overflow-hidden p-0">
              <Table className="text-xs">
                <TableHeader className="bg-muted/45 text-[11px] font-semibold">
                  {problemTable.getHeaderGroups().map((group) => (
                    <TableRow key={group.id}>
                      {group.headers.map((header) => {
                        const canSort = header.column.getCanSort()
                        const sorted = header.column.getIsSorted()
                        const ariaSort =
                          sorted === 'asc'
                            ? 'ascending'
                            : sorted === 'desc'
                              ? 'descending'
                              : canSort
                                ? 'none'
                                : undefined
                        return (
                          <TableHead key={header.id} aria-sort={ariaSort} className="px-4">
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex items-center gap-1 hover:text-foreground"
                              >
                                <problemTable.FlexRender header={header} />
                                {sorted === 'asc' ? (
                                  <ArrowUp className="size-3" aria-hidden="true" />
                                ) : sorted === 'desc' ? (
                                  <ArrowDown className="size-3" aria-hidden="true" />
                                ) : (
                                  <ArrowUpDown className="size-3 opacity-40" aria-hidden="true" />
                                )}
                              </button>
                            ) : (
                              <problemTable.FlexRender header={header} />
                            )}
                          </TableHead>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {problemTable.getRowModel().rows.map((row) => {
                    const p = row.original
                    const key = lessonKeyForProblem(p.id)
                    return (
                      <DsaProblemContextMenu
                        key={row.id}
                        asTableRow
                        problem={p}
                        isSolved={completedSet.has(key)}
                        onOpenLab={(mode) =>
                          void navigate({
                            to: '/editor',
                            search: { problem: p.id, mode },
                          })
                        }
                        onToggleSolved={() => toggleLessonComplete(key)}
                        onOpenPairedArch={(archId) =>
                          createSampleAndOpen(archId, 'mid', 15000)
                        }
                      >
                        {row.getAllCells().map((cell) => (
                          <TableCell key={cell.id} className="px-4 py-3">
                            <problemTable.FlexRender cell={cell} />
                          </TableCell>
                        ))}
                      </DsaProblemContextMenu>
                    )
                  })}
                </TableBody>
              </Table>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredProblems.map((problem) => {
                const key = lessonKeyForProblem(problem.id)
                const isDone = completedSet.has(key)

                return (
                  <DsaProblemContextMenu
                    key={problem.id}
                    problem={problem}
                    isSolved={isDone}
                    onOpenLab={(mode) =>
                      void navigate({
                        to: '/editor',
                        search: { problem: problem.id, mode },
                      })
                    }
                    onToggleSolved={() => toggleLessonComplete(key)}
                    onOpenPairedArch={(archId) =>
                      createSampleAndOpen(archId, 'mid', 15000)
                    }
                  >
                    <Card className="academy-hover-card h-full">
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
                            aria-pressed={isDone}
                            aria-label={isDone ? `Mark ${problem.title} unsolved` : `Mark ${problem.title} solved`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {isDone ? (
                              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            ) : (
                              <Circle className="size-3.5" aria-hidden="true" />
                            )}
                            <span>{isDone ? 'Solved' : 'Mark solved'}</span>
                          </button>
                        </div>
                        <CardTitle className="font-heading text-base font-bold">
                          {problem.title}
                        </CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {problem.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                          <Badge variant="outline">Time: {problem.timeComplexity}</Badge>
                          <Badge variant="outline">Space: {problem.spaceComplexity}</Badge>
                        </div>
                        <div className="space-y-1 rounded-xl border border-border bg-muted/25 p-3 font-mono text-[10.5px]">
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
                          <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-[11px]">
                            <span className="min-w-0 text-muted-foreground">
                              System class:{' '}
                              <span className="font-medium text-foreground">
                                {problem.pairedArchitectureTitle}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => createSampleAndOpen(problem.pairedArchitectureId!, 'mid', 15000)}
                              className="shrink-0 font-semibold text-foreground hover:underline"
                            >
                              Open 3D Studio
                            </button>
                          </div>
                        )}
                      </CardContent>

                      <CardFooter className="mt-auto justify-between gap-2 border-t border-border py-3">
                        <Link
                          to="/editor"
                          search={{ problem: problem.id, mode: 'starter' }}
                          className={cn(buttonVariants({ variant: 'ghost', size: 'xs', className: 'text-xs' }))}
                        >
                          Practice Starter
                        </Link>
                        <Link
                          to="/editor"
                          search={{ problem: problem.id, mode: 'solution' }}
                          className={cn(buttonVariants({ size: 'sm', className: 'gap-1.5 text-xs' }))}
                        >
                          <span>Open in Code Lab</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </CardFooter>
                    </Card>
                  </DsaProblemContextMenu>
                )
              })}
            </div>
          )}
        </div>

        <AcademyFooter />
      </main>
    </div>
  )
}
