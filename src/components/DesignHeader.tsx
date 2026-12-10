import {
  Blocks,
  Box,
  Layers,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import type { ViewMode } from '@/features/system-design/types'

interface DesignHeaderProps {
  viewMode: ViewMode
  onChangeViewMode: (mode: ViewMode) => void
  isArchitectOpen: boolean
  onOpenArchitect: () => void
  isPaletteOpen: boolean
  onTogglePalette: () => void
  isInspectorOpen: boolean
  onToggleInspector: () => void
  hasSelection: boolean
  onOpenImport: () => void
  isDark: boolean
  onToggleTheme: () => void
}

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof Box }> = [
  { id: '3d-iso', label: '3D Iso', icon: Box },
  { id: '3d-orbit', label: '3D Orbit', icon: Box },
  { id: '2d', label: '2D', icon: Layers },
]

export function DesignHeader({
  viewMode,
  onChangeViewMode,
  isArchitectOpen,
  onOpenArchitect,
  isPaletteOpen,
  onTogglePalette,
  isInspectorOpen,
  onToggleInspector,
  hasSelection,
  onOpenImport,
  isDark,
  onToggleTheme,
}: DesignHeaderProps) {
  return (
    <header className="z-30 grid h-13 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm">
      {/* Left: Brand + AI Prompt trigger */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background p-0.5 shadow-xs">
          <BrandLogo className="size-7" />
        </div>
        <div className="hidden min-w-0 items-center gap-1.5 lg:flex">
          <h1 className="truncate text-sm font-semibold tracking-tight text-foreground">
            Design System
          </h1>
          <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[10px]">
            3D
          </Badge>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isArchitectOpen ? 'secondary' : 'default'}
          onClick={onOpenArchitect}
          className="h-8 shrink-0 gap-1.5 rounded-lg text-xs"
          title="Open the AI prompt sheet"
        >
          <Sparkles className="size-3.5" />
          <span className="hidden sm:inline">AI Prompt</span>
          <span className="sm:hidden">Prompt</span>
        </Button>
      </div>

      {/* Center: View Mode Switcher */}
      <div
        role="group"
        aria-label="Canvas view mode"
        className="inline-flex shrink-0 items-center justify-self-center rounded-lg border border-border bg-muted/60 p-0.5"
      >
        {VIEW_MODES.map(({ id, label, icon: Icon }) => {
          const active = viewMode === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeViewMode(id)}
              aria-pressed={active}
              title={label}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                active
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          )
        })}
      </div>

      {/* Right: Panel toggles + Theme */}
      <div className="flex shrink-0 items-center justify-end gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={isPaletteOpen ? 'secondary' : 'outline'}
          onClick={onTogglePalette}
          className="h-8 gap-1.5 text-xs"
          title="Open 3D Components Catalog (K or /)"
        >
          <Blocks className="size-3.5" />
          <span className="hidden lg:inline">Components</span>
        </Button>

        <Button
          type="button"
          size="sm"
          variant={isInspectorOpen ? 'secondary' : 'outline'}
          onClick={onToggleInspector}
          className="relative h-8 gap-1.5 text-xs"
          title="Open Properties Inspector (I)"
        >
          <SlidersHorizontal className="size-3.5" />
          <span className="hidden lg:inline">Inspector</span>
          {hasSelection && <span className="size-1.5 rounded-full bg-primary" />}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onOpenImport}
          className="h-8 gap-1.5 text-xs"
          title="Import a saved design or view controls"
        >
          <Upload className="size-3.5" />
          <span className="hidden lg:inline">Import</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>
    </header>
  )
}
