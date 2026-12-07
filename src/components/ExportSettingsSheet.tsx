import { useState } from 'react'
import { Check, Copy, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { cn } from 'cn'

interface ExportSettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mermaidOutput: string
  jsonOutput: string
  onImportJson: (jsonText: string) => string | null
}

type TabId = 'export' | 'import' | 'controls'

export function ExportSettingsSheet({
  open,
  onOpenChange,
  mermaidOutput,
  jsonOutput,
  onImportJson,
}: ExportSettingsSheetProps) {
  const [tab, setTab] = useState<TabId>('export')
  const [copiedMode, setCopiedMode] = useState<'mermaid' | 'json' | null>(null)
  const [importText, setImportText] = useState('')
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
    a.download = 'design-system-architecture.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportSubmit = () => {
    const err = onImportJson(importText)
    if (err) {
      setImportError(err)
    } else {
      setImportError(null)
      setImportText('')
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
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImportText(reader.result)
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
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border px-4 py-3.5">
          <SheetTitle className="text-sm font-semibold">Export, Import &amp; Controls</SheetTitle>
          <SheetDescription className="text-xs">
            Export Mermaid/JSON, import saved designs, or review canvas shortcuts.
          </SheetDescription>

          <div className="mt-2.5 flex gap-1 rounded-lg bg-muted/60 p-1">
            {(
              [
                { id: 'export', label: 'Export' },
                { id: 'import', label: 'Import JSON' },
                { id: 'controls', label: 'Controls' },
              ] as Array<{ id: TabId; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  'flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors',
                  tab === t.id
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </SheetHeader>

        <div className="space-y-4 p-4">
          {tab === 'export' && (
            <>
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
                <span className="text-xs font-semibold text-foreground">
                  JSON Architecture Model
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={() => handleCopy(jsonOutput, 'json')}
                  >
                    {copiedMode === 'json' ? (
                      <>
                        <Check className="size-3.5" /> Copied JSON
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5" /> Copy JSON
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 gap-1.5"
                    onClick={handleDownloadJson}
                  >
                    <Download className="size-3.5" />
                    Download JSON
                  </Button>
                </div>
              </div>
            </>
          )}

          {tab === 'import' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Upload a saved .json file
                </label>
                <Input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="import-json" className="text-xs font-medium text-foreground">
                  Or paste architecture JSON
                </label>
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
                <div
                  role="alert"
                  className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive"
                >
                  {importError}
                </div>
              )}

              <Button
                type="button"
                className="w-full gap-1.5"
                onClick={handleImportSubmit}
                disabled={!importText.trim()}
              >
                <Upload className="size-3.5" />
                Load architecture onto board
              </Button>
            </div>
          )}

          {tab === 'controls' && (
            <div className="space-y-4">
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
                    • Drag components from the Components dock onto any view, or Shift+click to
                    multi-select components.
                  </li>
                  <li>
                    • Drag connector diamond grips to rearrange paths; double-click to reset routes.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-foreground">Keyboard Shortcuts</span>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 rounded-lg border border-border bg-muted/30 p-2.5 text-[11px]">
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
                    ['K or /', 'Toggle Components dock'],
                    ['Esc', 'Close context menu, clear selection, or dismiss sheet'],
                    ['Ctrl/Cmd + Enter', 'Generate architecture inside AI Prompt'],
                  ].map(([shortcut, desc]) => (
                    <div key={shortcut} className="contents">
                      <dt className="font-mono text-[10px] font-medium whitespace-nowrap text-foreground">
                        <kbd className="rounded border border-border bg-background px-1.5 py-0.5 shadow-2xs">
                          {shortcut}
                        </kbd>
                      </dt>
                      <dd className="text-muted-foreground">{desc}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
