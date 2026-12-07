import {
  Blocks,
  Box,
  Download,
  Layers,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import type { ViewMode } from '@/types/design'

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
  onOpenExport: () => void
  isDark: boolean
  onToggleTheme: () => void
}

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
  onOpenExport,
  isDark,
  onToggleTheme,
}: DesignHeaderProps) {
  return (
    <header className="z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm">
      {/* Left: Brand + AI Prompt Sheet trigger */}
      <div className="flex items-center gap-2">
        <div className="flex size-8.5 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background p-0.5 shadow-xs">
          <BrandLogo className="size-7" />
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <h1 className="text-sm font-semibold tracking-tight text-foreground">
            Design System
          </h1>
          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
            3D
          </Badge>
        </div>

        <Button
          type="button"
          size="sm"
          variant={isArchitectOpen ? 'secondary' : 'default'}
          onClick={onOpenArchitect}
          className="ml-1 h-8 gap-1.5 rounded-lg text-xs"
        >
          <Sparkles className="size-3.5" />
          <span className="hidden md:inline">AI Prompt</span>
          <span className="md:hidden">Prompt</span>
        </Button>
      </div>

      {/* Center: View Mode Switcher */}
      <div
        role="group"
        aria-label="Canvas view mode"
        className="inline-flex shrink-0 items-center rounded-lg border border-border bg-muted/60 p-0.5"
      >
        <button
          type="button"
          onClick={() => onChangeViewMode('3d-iso')}
          className={cn(
            'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            viewMode === '3d-iso'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Box className="size-3.5" />
          <span className="hidden sm:inline">3D Iso</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode('3d-orbit')}
          className={cn(
            'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            viewMode === '3d-orbit'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Box className="size-3.5" />
          <span className="hidden sm:inline">3D Orbit</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode('2d')}
          className={cn(
            'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            viewMode === '2d'
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Layers className="size-3.5" />
          <span className="hidden sm:inline">2D</span>
        </button>
      </div>

      {/* Right: Sheet triggers + Theme */}
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          size="sm"
          variant={isPaletteOpen ? 'secondary' : 'outline'}
          onClick={onTogglePalette}
          className="h-8 gap-1.5 text-xs"
          title="Open 3D Components Catalog"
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
          title="Open Properties Inspector"
        >
          <SlidersHorizontal className="size-3.5" />
          <span className="hidden lg:inline">Inspector</span>
          {hasSelection && <span className="size-1.5 rounded-full bg-primary" />}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onOpenExport}
          className="h-8 gap-1.5 text-xs"
          title="Export Mermaid / JSON & AI Settings"
        >
          <Download className="size-3.5" />
          <span className="hidden xl:inline">Export</span>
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
