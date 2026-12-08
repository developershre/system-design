import { useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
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
} from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  buildSampleArchitecturePreview,
  type SampleCategory,
  type StarterPromptIdea,
} from '@/features/system-design/architect/lib/generator'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { DETAIL_LEVEL_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { AppTopNav } from '@/features/home/components/AppTopNav'
import { useWorkspace } from '@/features/workspace/WorkspaceContext'
import { useSamplePreviewsQuery } from '@/features/workspace/queries/useWorkspaceQueries'
import type { DesignDetailLevel, ViewMode } from '@/types/design'

const SAMPLE_CATEGORIES: Array<'All' | SampleCategory> = [
  'All',
  'Social & Realtime',
  'Cloud & Infrastructure',
  'AI & Automation',
  'Commerce & FinTech',
  'Media & Streaming',
]

const PROMPT_CHIPS = [
  { label: '+ Redis Caching', addition: 'with low-latency Redis caching in front of the primary database' },
  { label: '+ 4x Sharded SQL', addition: 'using consistent-hash 4-shard Postgres persistence' },
  { label: '+ SSE & WebSocket Push', addition: 'returning streamed SSE updates and live WebSocket pushes back to client devices' },
] as const

/**
 * Refined New Document Studio & Sample Blueprints gallery.
 */
export function NewDocumentPage() {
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

  const inspectedPreview = useMemo(() => {
    if (!inspectedSample) return null
    return buildSampleArchitecturePreview(inspectedSample.id, sampleDetailLevel)
  }, [inspectedSample, sampleDetailLevel])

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

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-12 px-4 py-8 md:px-8 md:py-10">
          {/* Page Header */}
          <section className="academy-hero flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between md:p-7">
            <div className="space-y-2.5">
              <Badge variant="outline" className="border-primary/20 bg-primary/5 text-[11px] font-medium">
                <Sparkles className="mr-1.5 size-3.5 text-primary" />
                Start with an idea
              </Badge>
              <h1 className="academy-title font-heading text-foreground">
                Your next system starts here.
              </h1>
              <p className="academy-copy text-muted-foreground">
                Generate a design with AI, start from a blank canvas, or bring in a workspace you
                already have.
              </p>
            </div>
            <Link to="/samples" className="shrink-0">
              <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs">
                <BookOpen className="size-3.5" />
                <span>Browse Samples &amp; DS Problems</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
          </section>

          {/* Studio Creation Bento Grid */}
          <section aria-labelledby="new-document-heading" className="space-y-4">
            <h2 id="new-document-heading" className="sr-only">
              Create a New Document
            </h2>

            <div className="grid gap-5 lg:grid-cols-12">
              {/* Primary: AI System Architect (7 cols) */}
              <Card className="academy-hover-card border-primary/20 bg-gradient-to-br from-card to-primary/[0.035] lg:col-span-7">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-9 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                        <Sparkles className="size-4" />
                      </div>
                      <div>
                        <CardTitle className="text-base">AI System Architect</CardTitle>
                        <CardDescription className="text-xs">
                          Synthesizes multi-tier services, storage, and client return paths
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      Closed-Loop Output
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ai-doc-name" className="text-xs">
                        Document Name (optional)
                      </Label>
                      <Input
                        id="ai-doc-name"
                        value={aiName}
                        onChange={(e) => setAiName(e.target.value)}
                        placeholder="e.g. Realtime Notifications"
                        className="h-8.5 text-xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-foreground">Architecture Depth</span>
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
                          <ToggleGroupItem key={lvl} value={lvl} className="h-8.5 flex-1 text-xs">
                            {DETAIL_LEVEL_META[lvl].label}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ai-doc-prompt" className="text-xs">
                      Describe your system &amp; client output
                    </Label>
                    <Textarea
                      id="ai-doc-prompt"
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Example: A high-traffic ticket booking platform with edge rate limiting, Redis seat locks, Postgres orders, async email receipts, and live WebSocket seat availability returned to the user app..."
                      className="min-h-28 resize-y text-xs leading-relaxed"
                    />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground">Quick add:</span>
                      {PROMPT_CHIPS.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => appendPromptChip(chip.addition)}
                          className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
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

                <CardFooter className="mt-auto justify-between gap-3 border-t border-border/70 py-3.5">
                  <span className="text-[11px] text-muted-foreground">
                    Automatically opens Studio &amp; starts traffic simulation
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isGenerating}
                    onClick={() => void generateNewFileAndOpen(aiPrompt, aiDetailLevel, aiName)}
                    className="shrink-0 gap-1.5 px-4 text-xs"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-3.5" />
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
                      <div className="flex size-8 items-center justify-center rounded-lg border border-primary/15 bg-primary/10">
                        <FilePlus2 className="size-4 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-sm">Blank Architecture Canvas</CardTitle>
                        <CardDescription className="text-xs">
                          Empty spatial plane for manual drag &amp; drop modeling
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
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
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-foreground">Initial View</span>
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
                          <ToggleGroupItem value="3d-iso" className="h-8 flex-1 gap-1 text-[11px]">
                            <Box className="size-3" />
                            Iso
                          </ToggleGroupItem>
                          <ToggleGroupItem value="3d-orbit" className="h-8 flex-1 gap-1 text-[11px]">
                            <Box className="size-3" />
                            3D
                          </ToggleGroupItem>
                          <ToggleGroupItem value="2d" className="h-8 flex-1 gap-1 text-[11px]">
                            <Layers className="size-3" />
                            2D
                          </ToggleGroupItem>
                        </ToggleGroup>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="border-t border-border/70 py-2.5">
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
                      className="w-full gap-1.5 text-xs"
                    >
                      <FilePlus2 className="size-3.5" />
                      Create Blank Document
                    </Button>
                  </CardFooter>
                </Card>

                {/* Import JSON */}
                <Card size="sm" className="academy-hover-card flex-1">
                  <CardHeader>
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 items-center justify-center rounded-lg border border-cyan-500/20 bg-cyan-500/10">
                        <FileUp className="size-4 text-cyan-700 dark:text-cyan-300" />
                      </div>
                      <div>
                        <CardTitle className="text-sm">Import JSON Workspace</CardTitle>
                        <CardDescription className="text-xs">
                          Load a saved `.json` file or paste workspace JSON
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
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
                        className="h-8 flex-1 gap-1.5 text-xs"
                      >
                        <FileUp className="size-3.5" />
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
                        className="h-8 gap-1 px-3 text-xs"
                      >
                        <span>Import Paste</span>
                        <ArrowRight className="size-3" />
                      </Button>
                    </div>
                    <Textarea
                      id="import-json-paste"
                      value={importJsonText}
                      onChange={(e) => {
                        setImportJsonText(e.target.value)
                        if (importError) setImportError(null)
                      }}
                      placeholder='{ "nodes": [...], "edges": [...] }'
                      className="min-h-14 resize-y font-mono text-[11px]"
                    />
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
          <section aria-labelledby="sample-architectures-heading" className="space-y-5 pb-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2
                  id="sample-architectures-heading"
                  className="academy-section-title font-heading text-foreground"
                >
                  Sample Architectures ({filteredSamples.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Pre-configured production systems with explicit closed-loop return paths back to
                  the client device.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">Blueprint Detail:</span>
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

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search AWS, RAG, FinTech, WebSocket..."
                  className="h-8 pl-8 text-xs"
                />
              </div>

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
            </div>

            {filteredSamples.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-sm font-medium text-foreground">No matching sample blueprints</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try clearing your search query or choosing another category.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredSamples.map(({ starter, preview }) => {
                  const previewNodes = preview?.nodes ?? []
                  const previewEdges = preview?.edges ?? []

                  return (
                    <Card
                      key={starter.id}
                      className="academy-hover-card"
                    >
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="secondary" className="text-[10px]">
                            {starter.category}
                          </Badge>
                          <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                            <span>{starter.defaultRps.toLocaleString()} rps</span>
                            <span>·</span>
                            <span>{previewNodes.length} modules</span>
                            <span>·</span>
                            <span>{previewEdges.length} links</span>
                          </div>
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
                          <ArrowRight className="size-3.5" />
                        </Button>
                      </CardFooter>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Sample Flow Inspection Dialog */}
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
                    createSampleAndOpen(target.id, sampleDetailLevel, target.defaultRps)
                  }}
                  className="gap-1.5"
                >
                  <span>Open in Studio</span>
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
