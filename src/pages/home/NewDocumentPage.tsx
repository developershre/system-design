import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  Eye,
  FilePlus2,
  FileUp,
  Layers,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { BlueprintContextMenu } from '@/features/layout/components/AcademyContextMenus'
import { AcademyFooter } from '@/features/layout/components/AcademyFooter'
import { AppTopNav } from '@/features/layout/components/AppTopNav'
import { SamplePreviewDialog } from '@/features/layout/components/SamplePreviewDialog'
import {
  type SampleCategory,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { useWorkspace } from '@/features/system-design/workspace/WorkspaceContext'
import { useSamplePreviewsQuery } from '@/features/system-design/workspace/queries/useWorkspaceQueries'
import type { DesignDetailLevel, ViewMode } from '@/features/system-design/types'
import { cn } from 'cn'

const SAMPLE_CATEGORIES: Array<'All' | SampleCategory> = [
  'All',
  'Social & Realtime',
  'Cloud & Infrastructure',
  'AI & Automation',
  'Commerce & FinTech',
  'Media & Streaming',
]

const AI_PRESETS = [
  {
    label: 'Ticket Booking',
    name: 'Ticket Booking Engine',
    prompt:
      'A high-traffic ticket booking platform with edge rate limiting, Redis seat locks, Postgres orders, async email receipts, and live WebSocket seat availability returned to the user app.',
  },
  {
    label: 'Realtime Chat',
    name: 'Global Messaging Hub',
    prompt:
      'A low-latency team chat backend with API Gateway auth, sticky WebSocket hubs, Redis pub/sub fanout, Kafka message archival, and instant delivery receipts pushed back to clients.',
  },
  {
    label: 'RAG Copilot',
    name: 'Enterprise RAG Copilot',
    prompt:
      'An AI knowledge copilot with document ingestion workers, vector embeddings index, semantic cache, LLM gateway, and streaming SSE markdown citations returned to the browser.',
  },
  {
    label: 'Ride Sharing',
    name: 'Ride Sharing Platform',
    prompt:
      'A global ride sharing system with live geospatial matching, Redis driver location caches, WebSocket trip updates, dispatch queues, Postgres trip ledgers, and instant payment receipts returned to rider and driver apps.',
  },
  {
    label: 'IoT Telemetry',
    name: 'IoT Telemetry Platform',
    prompt:
      'A fleet-scale IoT platform using MQTT device gateways, authenticated ingestion, Kafka event buffers, stream processors, time-series storage, and threshold alerts pushed back to operations dashboards.',
  },
] as const

const PROMPT_CHIPS = [
  { label: '+ Redis Caching', addition: 'with low-latency Redis caching in front of the primary database' },
  { label: '+ 4x Sharded SQL', addition: 'using consistent-hash 4-shard Postgres persistence' },
  { label: '+ SSE & WebSocket Push', addition: 'returning streamed SSE updates and live WebSocket pushes back to client devices' },
] as const

/**
 * Swiss Bento New Document Studio & Sample Blueprints gallery.
 */
export function NewDocumentPage() {
  const navigate = useNavigate()
  const {
    allFiles,
    isGenerating,
    generateError,
    createBlankAndOpen,
    generateNewFileAndOpen,
    importAndOpen,
    createSampleAndOpen,
  } = useWorkspace()

  const [blankName, setBlankName] = useState('')
  const [blankViewMode, setBlankViewMode] = useState<ViewMode>('3d-iso')

  const [aiName, setAiName] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiDetailLevel, setAiDetailLevel] = useState<DesignDetailLevel>('mid')

  const [importJsonText, setImportJsonText] = useState('')
  const [importError, setImportError] = useState<string | null>(null)
  const [isDraggingJson, setIsDraggingJson] = useState(false)
  const jsonFileInputRef = useRef<HTMLInputElement>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<'All' | SampleCategory>('All')
  const [sampleDetailLevel, setSampleDetailLevel] = useState<DesignDetailLevel>('mid')
  const [inspectedSample, setInspectedSample] = useState<StarterPromptIdea | null>(null)

  const { data: sampleEntries = [] } = useSamplePreviewsQuery(sampleDetailLevel)

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return sampleEntries.filter(({ starter }) => {
      if (selectedCategory !== 'All' && starter.category !== selectedCategory) {
        return false
      }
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

  const appendPromptChip = (addition: string) => {
    setAiPrompt((prev) => {
      const trimmed = prev.trim()
      return trimmed ? `${trimmed} ${addition}` : `A scalable web application ${addition}`
    })
  }

  const handleJsonUpload = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setImportError('Could not read the selected JSON file.')
        return
      }
      const err = importAndOpen(reader.result, file.name)
      setImportError(err)
    }
    reader.onerror = () => setImportError('Failed to read JSON file.')
    reader.readAsText(file)
  }

  return (
    <div className="academy-page flex min-h-0 flex-1 flex-col text-foreground">
      <AppTopNav />

      <main id="academy-main" className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-11 px-4 py-8 md:px-8 md:py-10">
          {/* Swiss Page Header */}
          <section className="academy-hero flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:justify-between md:p-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 font-mono text-[10.5px] font-medium tracking-wider text-muted-foreground uppercase">
                <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Workspace Creation Studio
              </div>
              <h1 className="academy-title font-heading text-foreground">
                Your next system starts here.
              </h1>
              <p className="academy-copy text-muted-foreground">
                Synthesize an architecture with AI, open an empty 3D spatial plane, or import a
                saved workspace JSON file.
              </p>
            </div>
            <Link to="/system-design" className={cn(buttonVariants({ variant: 'outline', size: 'sm', className: 'shrink-0 gap-1.5 text-xs' }))}>
              <BookOpen className="size-3.5" aria-hidden="true" />
              <span>All System Design Blueprints</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </section>

          {/* Studio Creation Bento Grid */}
          <section aria-labelledby="new-document-heading" className="space-y-4">
            <h2 id="new-document-heading" className="sr-only">
              Create a New Document
            </h2>

            <div className="grid gap-5 lg:grid-cols-12">
              {/* Primary: AI System Architect (7 cols) */}
              <Card className="academy-hover-card lg:col-span-7">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 items-center justify-center rounded-xl border border-border bg-muted/50 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="size-4.5" aria-hidden="true" />
                      </div>
                      <div>
                        <CardTitle className="font-heading text-base font-bold">
                          AI System Architect
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Synthesizes multi-tier services, storage, and client return paths
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      Closed-Loop Output
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* One-Click Example Templates */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10.5px] font-semibold text-muted-foreground uppercase">
                      Presets:
                    </span>
                    {AI_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setAiName(preset.name)
                          setAiPrompt(preset.prompt)
                        }}
                        className="rounded-md border border-border bg-muted/45 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ai-doc-name" className="text-xs">
                        Document Name (optional)
                      </Label>
                      <Input
                        id="ai-doc-name"
                        value={aiName}
                        onChange={(e) => setAiName(e.target.value)}
                        placeholder="e.g. Realtime Notifications"
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-foreground">
                        Architecture Depth
                      </span>
                      <ToggleGroup
                        variant="outline"
                        size="sm"
                        spacing={0}
                        value={[aiDetailLevel]}
                        onValueChange={(vals) => {
                          const next = vals[vals.length - 1] as DesignDetailLevel | undefined
                          if (next) setAiDetailLevel(next)
                        }}
                        className="w-full"
                      >
                        {(['low', 'mid', 'high'] as const).map((lvl) => (
                          <ToggleGroupItem key={lvl} value={lvl} className="h-9 flex-1 text-xs">
                            {DETAIL_LEVEL_META[lvl].label}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="ai-doc-prompt" className="text-xs">
                        Describe your system &amp; client output
                      </Label>
                      <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                        {aiPrompt.trim().length} chars
                      </span>
                    </div>
                    <Textarea
                      id="ai-doc-prompt"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Describe traffic patterns, caching, storage, and what the client device receives..."
                      className="min-h-32 resize-y text-xs leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        Append pattern:
                      </span>
                      {PROMPT_CHIPS.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => appendPromptChip(chip.addition)}
                          className="rounded-full border border-border bg-muted/45 px-2.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {generateError && (
                    <Alert variant="destructive" className="py-2">
                      <AlertDescription className="text-xs">{generateError}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>

                <CardFooter className="mt-auto justify-between gap-3 border-t border-border py-3.5">
                  <span className="text-[11px] text-muted-foreground">
                    Automatically opens 3D Studio &amp; starts simulation
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isGenerating}
                    onClick={() => void generateNewFileAndOpen(aiPrompt, aiDetailLevel, aiName)}
                    className="shrink-0 gap-1.5 px-4 text-xs font-semibold shadow-2xs"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-3.5" aria-hidden="true" />
                        Generate &amp; Open Studio
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>

              {/* Right Column: Blank Canvas + Import JSON (5 cols) */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                {/* Blank Canvas */}
                <Card size="sm" className="academy-hover-card">
                  <CardHeader>
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-9 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground">
                        <FilePlus2 className="size-4" aria-hidden="true" />
                      </div>
                      <div>
                        <CardTitle className="font-heading text-sm font-bold">
                          Blank Architecture Canvas
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Empty spatial plane for manual drag &amp; drop modeling
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3.5">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label htmlFor="blank-doc-name" className="text-[11px]">
                          Document Name
                        </Label>
                        <Input
                          id="blank-doc-name"
                          value={blankName}
                          onChange={(e) => setBlankName(e.target.value)}
                          placeholder={`Architecture ${allFiles.length + 1}`}
                          className="h-8.5 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-foreground">
                          Initial View
                        </span>
                        <ToggleGroup
                          variant="outline"
                          size="sm"
                          spacing={0}
                          value={[blankViewMode]}
                          onValueChange={(vals) => {
                            const next = vals[vals.length - 1] as ViewMode | undefined
                            if (next) setBlankViewMode(next)
                          }}
                          className="w-full"
                        >
                          <ToggleGroupItem value="3d-iso" className="h-8.5 flex-1 gap-1 text-[11px]">
                            <Box className="size-3" aria-hidden="true" />
                            Iso
                          </ToggleGroupItem>
                          <ToggleGroupItem value="3d-orbit" className="h-8.5 flex-1 gap-1 text-[11px]">
                            <Box className="size-3" aria-hidden="true" />
                            3D
                          </ToggleGroupItem>
                          <ToggleGroupItem value="2d" className="h-8.5 flex-1 gap-1 text-[11px]">
                            <Layers className="size-3" aria-hidden="true" />
                            2D
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="border-t border-border py-2.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        createBlankAndOpen({
                          name: blankName.trim() || `Architecture ${allFiles.length + 1}`,
                          viewMode: blankViewMode,
                        })
                      }
                      className="w-full gap-1.5 bg-card text-xs"
                    >
                      <FilePlus2 className="size-3.5" aria-hidden="true" />
                      Create Blank Document
                    </Button>
                  </CardFooter>
                </Card>

                {/* Import JSON */}
                <Card
                  size="sm"
                  onDragOver={(e) => {
                    e.preventDefault()
                    setIsDraggingJson(true)
                  }}
                  onDragLeave={() => setIsDraggingJson(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setIsDraggingJson(false)
                    handleJsonUpload(e.dataTransfer.files?.[0])
                  }}
                  className={cn(
                    'academy-hover-card flex-1 transition-colors',
                    isDraggingJson && 'border-emerald-500 bg-emerald-500/[0.06]',
                  )}
                >
                  <CardHeader>
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-9 items-center justify-center rounded-xl border border-border bg-muted/50 text-sky-600 dark:text-sky-400">
                        <FileUp className="size-4" aria-hidden="true" />
                      </div>
                      <div>
                        <CardTitle className="font-heading text-sm font-bold">
                          Import JSON Workspace
                        </CardTitle>
                        <CardDescription className="text-xs">
                          Drop a `.json` file here, browse, or paste workspace JSON
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3.5">
                    <input
                      ref={jsonFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => {
                        handleJsonUpload(e.target.files?.[0])
                        e.target.value = ''
                      }}
                      className="hidden"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => jsonFileInputRef.current?.click()}
                        className="h-8.5 flex-1 gap-1.5 text-xs"
                      >
                        <FileUp className="size-3.5" aria-hidden="true" />
                        Upload .json
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={!importJsonText.trim()}
                        onClick={() => {
                          const err = importAndOpen(importJsonText)
                          setImportError(err)
                        }}
                        className="h-8.5 gap-1 px-3 text-xs"
                      >
                        <span>Import Paste</span>
                        <ArrowRight className="size-3" aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="import-json-paste" className="text-[11px]">
                        Workspace JSON Payload
                      </Label>
                      <Textarea
                        id="import-json-paste"
                        value={importJsonText}
                        onChange={(e) => {
                          setImportJsonText(e.target.value)
                          if (importError) setImportError(null)
                        }}
                        placeholder='{ "nodes": [...], "edges": [...] }'
                        className="min-h-16 resize-y font-mono text-[11px]"
                      />
                    </div>
                    {importError && (
                      <Alert variant="destructive" className="py-1.5">
                        <AlertDescription className="text-xs">{importError}</AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </section>

          <Separator />

          {/* Sample Architectures Gallery */}
          <section aria-labelledby="sample-architectures-heading" className="space-y-5 pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-1">
                <span className="font-mono text-[10.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Starter Blueprints
                </span>
                <h2
                  id="sample-architectures-heading"
                  className="academy-section-title font-heading text-foreground"
                >
                  Sample Architecture Blueprints ({filteredSamples.length})
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Blueprint Detail:</span>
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
                    <ToggleGroupItem key={lvl} value={lvl} className="h-7.5 px-2.5 text-[11px]">
                      {DETAIL_LEVEL_META[lvl].label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  aria-label="Filter sample blueprints"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search AWS, RAG, FinTech, WebSocket..."
                  className="h-8.5 pr-7 pl-8 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_CATEGORIES.map((category) => (
                  <Button
                    key={category}
                    type="button"
                    size="xs"
                    variant={selectedCategory === category ? 'default' : 'outline'}
                    onClick={() => setSelectedCategory(category)}
                    className="h-7.5 px-2.5 text-[11px]"
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </div>

            {filteredSamples.length === 0 ? (
              <Card className="flex flex-col items-center gap-2 p-10 text-center">
                <p className="text-sm font-semibold text-foreground">
                  No matching sample blueprints
                </p>
                <p className="text-xs text-muted-foreground">
                  Try clearing your search query or choosing another category.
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
                {filteredSamples.map(({ starter, preview }) => {
                  const previewNodes = preview?.nodes ?? []
                  const previewEdges = preview?.edges ?? []

                  return (
                    <BlueprintContextMenu
                      key={starter.id}
                      sample={starter}
                      detailLevel={sampleDetailLevel}
                      onChangeDetailLevel={setSampleDetailLevel}
                      onInspect={() => setInspectedSample(starter)}
                      onOpenStudio={() =>
                        createSampleAndOpen(starter.id, sampleDetailLevel, starter.defaultRps)
                      }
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
                          <Badge variant="secondary" className="text-[10px]">
                            {starter.category}
                          </Badge>
                          <div className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                            <span>{starter.defaultRps.toLocaleString()} rps</span>
                            <span>·</span>
                            <span>{previewNodes.length} modules</span>
                            <span>·</span>
                            <span>{previewEdges.length} links</span>
                          </div>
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
                          onClick={() =>
                            createSampleAndOpen(starter.id, sampleDetailLevel, starter.defaultRps)
                          }
                          className="gap-1.5 text-xs"
                        >
                          <span>Use Blueprint</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Button>
                      </CardFooter>
                    </Card>
                    </BlueprintContextMenu>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        <AcademyFooter />
      </main>

      <SamplePreviewDialog
        sample={inspectedSample}
        detailLevel={sampleDetailLevel}
        onClose={() => setInspectedSample(null)}
        onOpenInStudio={(target) =>
          createSampleAndOpen(target.id, sampleDetailLevel, target.defaultRps)
        }
        ctaLabel="Open in 3D Studio"
      />
    </div>
  )
}
