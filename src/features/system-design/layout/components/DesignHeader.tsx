import {
  Blocks,
  BookOpen,
  Box,
  Code2,
  Download,
  FolderTree,
  Home,
  Layers,
  LayoutTemplate,
  Moon,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react'
import { BrandLogo } from '@/features/layout/components/BrandLogo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useSidebar } from '@/components/ui/sidebar'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { SidebarTabId } from '@/features/system-design/layout/components/WorkspaceSidebar'
import type { ViewMode } from '@/features/system-design/types'

interface DesignHeaderProps {
  onGoHome: () => void
  onOpenNewPage: () => void
  onOpenSamplesPage: () => void
  onOpenDataStructures: () => void
  sidebarTab: SidebarTabId
  onOpenSidebarTab: (tab: SidebarTabId) => void
  fileCount: number
  viewMode: ViewMode
  onChangeViewMode: (mode: ViewMode) => void
  isArchitectOpen: boolean
  onOpenArchitect: () => void
  isInspectorOpen: boolean
  onToggleInspector: () => void
  hasSelection: boolean
  onOpenExport: () => void
  isDark: boolean
  onToggleTheme: () => void
}

export function DesignHeader({
  onGoHome,
  onOpenNewPage,
  onOpenSamplesPage,
  onOpenDataStructures,
  sidebarTab,
  onOpenSidebarTab,
  fileCount,
  viewMode,
  onChangeViewMode,
  isArchitectOpen,
  onOpenArchitect,
  isInspectorOpen,
  onToggleInspector,
  hasSelection,
  onOpenExport,
  isDark,
  onToggleTheme,
}: DesignHeaderProps) {
  const { toggleSidebar, open, openMobile, isMobile, setOpen } = useSidebar()
  const sidebarActive = isMobile ? openMobile : open

  const handleTabButton = (target: SidebarTabId) => {
    if (sidebarActive && sidebarTab === target) {
      toggleSidebar()
    } else {
      onOpenSidebarTab(target)
      setOpen(true)
    }
  }

  return (
    <header className="z-30 flex h-13 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/95 px-3 backdrop-blur-sm">
      {/* Left: Brand + Home / New & Samples / AI Prompt trigger */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Home"
          className="flex items-center gap-2 rounded-lg pr-1 transition-opacity hover:opacity-80"
        >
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
        </button>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={onGoHome}
                aria-label="Home page"
                className="h-8 w-8"
              />
            }
          >
            <Home className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Home Page</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenSamplesPage}
                className="h-8 gap-1.5 text-xs"
              />
            }
          >
            <BookOpen className="size-3.5" />
            <span className="hidden xl:inline">Samples &amp; Problems</span>
            <span className="hidden sm:inline xl:hidden">Samples</span>
          </TooltipTrigger>
          <TooltipContent>Sample Architectures &amp; Data Structure Problems</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={onOpenNewPage}
                aria-label="New Document"
                className="h-8 w-8"
              />
            }
          >
            <LayoutTemplate className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>New Document Launcher</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm"
                variant="outline"
                onClick={onOpenDataStructures}
                aria-label="Data Structure Editor"
                className="h-8 w-8"
              />
            }
          >
            <Code2 className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>Data Structure Editor &amp; Visualizer</TooltipContent>
        </Tooltip>

        <Button
          type="button"
          size="sm"
          variant={isArchitectOpen ? 'secondary' : 'default'}
          onClick={onOpenArchitect}
          className="h-8 gap-1.5 rounded-lg text-xs"
        >
          <Sparkles className="size-3.5" />
          <span className="hidden md:inline">AI Prompt</span>
          <span className="md:hidden">Prompt</span>
        </Button>
      </div>

      {/* Center: View Mode Switcher using shadcn ToggleGroup */}
      <ToggleGroup
        aria-label="Canvas view mode"
        variant="outline"
        size="sm"
        spacing={0}
        value={[viewMode]}
        onValueChange={(vals) => {
          const next = vals[vals.length - 1] as ViewMode | undefined
          if (next) onChangeViewMode(next)
        }}
        className="shrink-0 bg-muted/50 p-0.5"
      >
        <ToggleGroupItem value="3d-iso" className="h-7 gap-1 px-2.5 text-xs">
          <Box className="size-3.5" />
          <span className="hidden sm:inline">3D Iso</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="3d-orbit" className="h-7 gap-1 px-2.5 text-xs">
          <Box className="size-3.5" />
          <span className="hidden sm:inline">3D Orbit</span>
        </ToggleGroupItem>
        <ToggleGroupItem value="2d" className="h-7 gap-1 px-2.5 text-xs">
          <Layers className="size-3.5" />
          <span className="hidden sm:inline">2D</span>
        </ToggleGroupItem>
      </ToggleGroup>

      {/* Right: Sidebar & Sheet triggers + Theme */}
      <div className="flex shrink-0 items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="sm"
                variant={sidebarActive && sidebarTab === 'files' ? 'secondary' : 'outline'}
                onClick={() => handleTabButton('files')}
                className="h-8 gap-1.5 text-xs"
              />
            }
          >
            <FolderTree className="size-3.5" />
            <span className="hidden lg:inline">Explorer</span>
            <Badge variant="secondary" className="h-4 px-1 font-mono text-[9px]">
              {fileCount}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>Toggle File Explorer (F)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="sm"
                variant={sidebarActive && sidebarTab === 'components' ? 'secondary' : 'outline'}
                onClick={() => handleTabButton('components')}
                className="h-8 gap-1.5 text-xs"
              />
            }
          >
            <Blocks className="size-3.5" />
            <span className="hidden lg:inline">Components</span>
          </TooltipTrigger>
          <TooltipContent>Toggle Components Catalog (K)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="sm"
                variant={isInspectorOpen ? 'secondary' : 'outline'}
                onClick={onToggleInspector}
                className="relative h-8 gap-1.5 text-xs"
              />
            }
          >
            <SlidersHorizontal className="size-3.5" />
            <span className="hidden lg:inline">Inspector</span>
            {hasSelection && <span className="size-1.5 rounded-full bg-primary" />}
          </TooltipTrigger>
          <TooltipContent>Toggle Properties Inspector (I)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenExport}
                className="h-8 gap-1.5 text-xs"
              />
            }
          >
            <Download className="size-3.5" />
            <span className="hidden xl:inline">Export</span>
          </TooltipTrigger>
          <TooltipContent>Export Mermaid / JSON &amp; Controls</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              />
            }
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </TooltipTrigger>
          <TooltipContent>{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  )
}
