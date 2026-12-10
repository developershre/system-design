import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Circle,
  Code2,
  Eye,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { BlueprintContextMenu } from '@/features/layout/components/AcademyContextMenus'
import { AcademyFooter } from '@/features/layout/components/AcademyFooter'
import { AppTopNav } from '@/features/layout/components/AppTopNav'
import { SamplePreviewDialog } from '@/features/layout/components/SamplePreviewDialog'
import { lessonKeyForArch } from '@/features/learning/curriculum'
import {
  type SampleCategory,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { useWorkspace } from '@/features/system-design/workspace/WorkspaceContext'
import { useSamplePreviewsQuery } from '@/features/system-design/workspace/queries/useWorkspaceQueries'
import type { DesignDetailLevel } from '@/features/system-design/types'
import { cn } from 'cn'

const SAMPLE_CATEGORIES: Array<'All' | SampleCategory> = [
  'All',
  'Social & Realtime',
  'Cloud & Infrastructure',
  'AI & Automation',
  'Commerce & FinTech',
  'Media & Streaming',
]

/**
 * Dedicated System Design Blueprints & Architecture Questions page (`/system-design`).
 */
export function SystemDesignCatalogPage() {
  const navigate = useNavigate()
  const {
    completedLessonIds,
    toggleLessonComplete,
    markLessonComplete,
    createSampleAndOpen,
    openArchitectInStudio,
  } = useWorkspace()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'All' | SampleCategory>('All')
  const [sampleDetailLevel, setSampleDetailLevel] = useState<DesignDetailLevel>('mid')
  const [inspectedSample, setInspectedSample] = useState<StarterPromptIdea | null>(null)

  const { data: sampleEntries = [] } = useSamplePreviewsQuery(sampleDetailLevel)
  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds])

  const completedCount = sampleEntries.filter((e) =>
    completedSet.has(lessonKeyForArch(e.starter.id)),
  ).length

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

  const openArchLab = (starterId: string, defaultRps: number) => {
    markLessonComplete(lessonKeyForArch(starterId))
    createSampleAndOpen(starterId, sampleDetailLevel, defaultRps)
  }

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-8 px-4 py-8 md:px-8 md:py-10">
          {/* Header */}
          <section className="academy-hero flex flex-col gap-5 p-6 md:flex-row md:items-end md:justify-between md:p-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-[10.5px] font-medium tracking-wider text-muted-foreground uppercase">
                <Box className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                System Design · {sampleEntries.length} Blueprints ({completedCount} completed)
              </div>
              <h1 className="academy-title font-heading text-foreground">
                System Design Blueprints
              </h1>
              <p className="academy-copy text-muted-foreground">
                Explore production-grade distributed architectures, inspect closed-loop request and
                response flows, and stress-test them in 3D Studio.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openArchitectInStudio}
                className="gap-1.5 text-xs"
              >
                <Sparkles className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                AI Architect
              </Button>
              <Link to="/new" className={cn(buttonVariants({ size: 'sm', className: 'gap-1.5 text-xs' }))}>
                <Plus className="size-3.5" aria-hidden="true" />
                New Sandbox
              </Link>
            </div>
          </section>

          {/* Filter & Depth Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {SAMPLE_CATEGORIES.map((category) => (
                <Button
                  key={category}
                  type="button"
                  size="xs"
                  variant={selectedCategory === category ? 'default' : 'outline'}
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className="h-7.5 px-2.5 text-[11px]"
                >
                  {category}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label="Search system design blueprints"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search blueprints..."
                  className="h-8 pr-7 pl-8 text-xs"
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

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Depth:</span>
                <ToggleGroup
                  aria-label="Blueprint detail depth"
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
                    <ToggleGroupItem key={lvl} value={lvl} className="h-8 px-2.5 text-[11px]">
                      {DETAIL_LEVEL_META[lvl].label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </div>
          </div>

          {/* Blueprints Grid */}
          {filteredSamples.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 p-10 text-center">
              <p className="text-sm font-semibold text-foreground">
                No matching System Design blueprints
              </p>
              <p className="text-xs text-muted-foreground">
                Try another category or clear your search query.
              </p>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedCategory('All')
                }}
                className="mt-1"
              >
                Reset filters
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredSamples.map(({ starter, preview }, idx) => {
                const previewNodes = preview?.nodes ?? []
                const key = lessonKeyForArch(starter.id)
                const isDone = completedSet.has(key)

                return (
                  <BlueprintContextMenu
                    key={starter.id}
                    sample={starter}
                    isCompleted={isDone}
                    detailLevel={sampleDetailLevel}
                    onChangeDetailLevel={setSampleDetailLevel}
                    onInspect={() => setInspectedSample(starter)}
                    onOpenStudio={() => openArchLab(starter.id, starter.defaultRps)}
                    onToggleComplete={() => toggleLessonComplete(key)}
                    onOpenPairedProblem={(problemId) =>
                      void navigate({
                        to: '/editor',
                        search: { problem: problemId, mode: 'starter' },
                      })
                    }
                  >
                    <Card className="academy-hover-card h-full">
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className="font-mono text-[10px]">
                              BP {String(idx + 1).padStart(2, '0')}
                            </Badge>
                            <Badge variant="secondary" className="text-[10px]">
                              {starter.category}
                            </Badge>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {starter.defaultRps.toLocaleString()} rps
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleLessonComplete(key)}
                            aria-pressed={isDone}
                            aria-label={isDone ? `Mark ${starter.title} not done` : `Mark ${starter.title} done`}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {isDone ? (
                              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            ) : (
                              <Circle className="size-3.5" aria-hidden="true" />
                            )}
                            <span>{isDone ? 'Completed' : 'Mark done'}</span>
                          </button>
                        </div>
                        <CardTitle className="font-heading text-base font-bold">
                          {starter.title}
                        </CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {starter.tagline}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-muted/30 p-2.5">
                          {previewNodes.map((node, index) => (
                            <div key={node.id} className="flex items-center gap-1">
                              <span
                                title={MODULE_MAP[node.type]?.label ?? node.name}
                                className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-foreground"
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
                          <div className="rounded-xl border border-border bg-muted/20 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                              <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                              Client receives:{' '}
                            </span>
                            {preview.clientOutput}
                          </div>
                        )}

                        {starter.pairedProblemId && starter.pairedProblemTitle && (
                          <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-1.5 text-[11px]">
                            <span className="min-w-0 text-muted-foreground">
                              Related DSA:{' '}
                              <span className="font-medium text-foreground">
                                {starter.pairedProblemTitle}
                              </span>
                            </span>
                            <Link
                              to="/editor"
                              search={{ problem: starter.pairedProblemId, mode: 'starter' }}
                              className="inline-flex shrink-0 items-center gap-1 font-semibold text-foreground hover:underline"
                            >
                              <Code2 className="size-3" aria-hidden="true" />
                              Code Lab
                            </Link>
                          </div>
                        )}
                      </CardContent>

                      <CardFooter className="mt-auto justify-between gap-2 border-t border-border py-3">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          onClick={() => setInspectedSample(starter)}
                          className="gap-1.5 px-2 text-xs"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Inspect Flow
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openArchLab(starter.id, starter.defaultRps)}
                          className="gap-1.5 text-xs"
                        >
                          <span>Open in 3D Studio</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Button>
                      </CardFooter>
                    </Card>
                  </BlueprintContextMenu>
                )
              })}
            </div>
          )}
        </div>

        <AcademyFooter />
      </main>

      <SamplePreviewDialog
        sample={inspectedSample}
        detailLevel={sampleDetailLevel}
        onClose={() => setInspectedSample(null)}
        onOpenInStudio={(target) => openArchLab(target.id, target.defaultRps)}
        ctaLabel="Open in 3D Studio"
      />
    </div>
  )
}
