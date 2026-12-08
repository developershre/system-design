import { useState } from 'react'
import { AlertCircle, Check, Copy, Download, FilePlus2, Upload } from 'lucide-react'
import { slugifyFilename } from '@/features/system-design/files/lib/fileStore'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

interface ExportSettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeFileName: string
  mermaidOutput: string
  jsonOutput: string
  onImportJson: (jsonText: string) => string | null
  onImportAsNewFile: (jsonText: string, fileNameHint?: string) => string | null
}

type TabId = 'export' | 'import' | 'controls'

export function ExportSettingsSheet({
  open,
  onOpenChange,
  activeFileName,
  mermaidOutput,
  jsonOutput,
  onImportJson,
  onImportAsNewFile,
}: ExportSettingsSheetProps) {
  const [tab, setTab] = useState<TabId>('export')
  const [copiedMode, setCopiedMode] = useState<'mermaid' | 'json' | null>(null)
  const [importText, setImportText] = useState('')
  const [uploadedFileName, setUploadedFileName] = useState<string | undefined>(undefined)
  const [importError, setImportError] = useState<string | null>(null)

  const handleCopy = async (text: string, mode: 'mermaid' | 'json') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedMode(mode)
      setTimeout(() => setCopiedMode(null), 1600)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleDownloadJson = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slugifyFilename(activeFileName)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportSubmit = (asNewFile: boolean) => {
    const err = asNewFile
      ? onImportAsNewFile(importText, uploadedFileName)
      : onImportJson(importText)
    if (err) {
      setImportError(err)
    } else {
      setImportError(null)
      setImportText('')
      setUploadedFileName(undefined)
      onOpenChange(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 512 * 1024) {
      setImportError('File is too large (maximum 512 KB JSON supported).')
      e.target.value = ''
      return
    }
    const baseName = file.name.replace(/\.json$/i, '')
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result)
        setUploadedFileName(baseName)
        setImportError(null)
      }
    }
    reader.readAsText(file)
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (next) {
          setImportError(null)
        }
      }}
    >
      <SheetContent side="right" className="flex w-full flex-col p-0 sm:max-w-md">
        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next as TabId)}
          className="flex min-h-0 flex-1 flex-col gap-0"
        >
          <SheetHeader className="shrink-0 border-b border-border px-4 py-3.5">
            <SheetTitle className="text-sm font-semibold">Export, Import &amp; Controls</SheetTitle>
            <SheetDescription className="text-xs">
              Export Mermaid/JSON, import saved designs, or review canvas shortcuts.
            </SheetDescription>

            <TabsList className="mt-2.5 grid w-full grid-cols-3">
              <TabsTrigger value="export" className="text-xs">
                Export
              </TabsTrigger>
              <TabsTrigger value="import" className="text-xs">
                Import JSON
              </TabsTrigger>
              <TabsTrigger value="controls" className="text-xs">
                Controls
              </TabsTrigger>
            </TabsList>
          </SheetHeader>

          <ScrollArea className="min-h-0 flex-1">
            <div className="p-4">
              <TabsContent value="export" className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">
                      Mermaid Flowchart
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="gap-1"
                      onClick={() => handleCopy(mermaidOutput, 'mermaid')}
                    >
                      {copiedMode === 'mermaid' ? (
                        <>
                          <Check className="size-3" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" /> Copy Mermaid
                        </>
                      )}
                    </Button>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-[11px] leading-relaxed">
                    {mermaidOutput}
                  </pre>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      JSON Architecture Model
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="gap-1"
                        onClick={() => handleCopy(jsonOutput, 'json')}
                      >
                        {copiedMode === 'json' ? (
                          <>
                            <Check className="size-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3" /> Copy JSON
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="xs"
                        className="gap-1"
                        onClick={handleDownloadJson}
                      >
                        <Download className="size-3" />
                        Download
                      </Button>
                    </div>
                  </div>
                  <pre className="max-h-56 overflow-auto rounded-lg border border-border bg-muted/50 p-3 font-mono text-[11px] leading-relaxed">
                    {jsonOutput}
                  </pre>
                </div>
              </TabsContent>

              <TabsContent value="import" className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    Upload a saved .json file
                  </Label>
                  <Input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="import-json" className="text-xs font-medium text-foreground">
                    Or paste architecture JSON
                  </Label>
                  <Textarea
                    id="import-json"
                    rows={8}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder='{ "nodes": [...], "edges": [...] }'
                    className="font-mono text-[11px]"
                  />
                </div>

                {importError && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" />
                    <AlertDescription className="text-xs">{importError}</AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5"
                    onClick={() => handleImportSubmit(false)}
                    disabled={!importText.trim()}
                  >
                    <Upload className="size-3.5" />
                    Replace Current
                  </Button>
                  <Button
                    type="button"
                    className="gap-1.5"
                    onClick={() => handleImportSubmit(true)}
                    disabled={!importText.trim()}
                  >
                    <FilePlus2 className="size-3.5" />
                    Import as New File
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="controls" className="space-y-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground">
                    Right-Click Context Menu &amp; Board Controls
                  </span>
                  <ul className="space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    <li>
                      • <strong className="text-foreground">Right-click</strong> any component,
                      connector, group pill, or empty space for quick actions (Connect, Duplicate,
                      Split/Insert, Reverse, Quick Add, Group, or Delete).
                    </li>
                    <li>
                      • Drag empty board space (or middle-mouse, or right-drag in 3D Orbit) to pan
                      across the grid.
                    </li>
                    <li>
                      • Drag components from the Components sidebar onto any view, or Shift+click to
                      multi-select components.
                    </li>
                    <li>
                      • Drag connector diamond grips to rearrange paths; double-click to reset
                      routes.
                    </li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-foreground">Keyboard Shortcuts</span>
                  <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-lg border border-border bg-muted/30 p-2.5 text-[11px]">
                    {[
                      ['Del / Backspace', 'Delete selected component, connector, group, or multi-selection'],
                      ['Ctrl/Cmd + D', 'Duplicate selected component(s)'],
                      ['Ctrl/Cmd + G', 'Group selected component(s)'],
                      ['R', 'Reverse direction of selected connector'],
                      ['F', 'Flip bend route of selected connector'],
                      ['C', 'Center camera on selected component or diagram'],
                      ['L', 'Tidy & auto-layout board'],
                      ['Space', 'Play or pause simulation packet flow'],
                      ['← / →', 'Step simulation backward / forward'],
                      ['1 / 2 / 3', 'Switch view (3D Iso / 3D Orbit / 2D)'],
                      ['I', 'Toggle Inspector sheet'],
                      ['H or ?', 'Open beginner Component Info & Guide dialog'],
                      ['K or /', 'Toggle Components sidebar'],
                      ['Esc', 'Close context menu, clear selection, or dismiss sheet'],
                      ['Ctrl/Cmd + Enter', 'Generate architecture inside AI Prompt'],
                    ].map(([shortcut, desc]) => (
                      <div key={shortcut} className="contents">
                        <dt>
                          <Kbd className="border border-border bg-background px-1.5 font-mono text-[10px] text-foreground shadow-2xs">
                            {shortcut}
                          </Kbd>
                        </dt>
                        <dd className="text-muted-foreground">{desc}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  )
}
