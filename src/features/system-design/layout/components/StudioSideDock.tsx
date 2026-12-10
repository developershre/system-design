import { useState } from "react";
import {
  ArrowUpRight,
  Blocks,
  BookOpen,
  Box,
  Code2,
  Download,
  FilePlus2,
  FolderTree,
  Globe,
  Home,
  Layers,
  LayoutGrid,
  LocateFixed,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Route,
  SlidersHorizontal,
  Sparkles,
  SquareDashed,
  Sun,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BrandLogo } from "@/features/layout/components/BrandLogo";
import type { SidebarTabId } from "@/features/system-design/layout/components/WorkspaceSidebar";
import type { ViewMode } from "@/features/system-design/types";
import { cn } from "cn";

interface StudioSideDockProps {
  activeFileName: string;
  nodeCount: number;
  edgeCount: number;
  fileCount: number;
  isPanelOpen: boolean;
  sidebarTab: SidebarTabId;
  onTogglePanelTab: (tab: SidebarTabId) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  isArchitectOpen: boolean;
  onToggleArchitect: () => void;
  isInspectorOpen: boolean;
  onToggleInspector: () => void;
  hasSelection: boolean;
  isAreaDrawMode: boolean;
  onToggleAreaDrawMode: () => void;
  isPlaying: boolean;
  hasSimulation: boolean;
  onTogglePlay: () => void;
  onReplaySim: () => void;
  onAutoLayout: () => void;
  onCenterView: () => void;
  onResetAllRoutes: () => void;
  onClearCanvas: () => void;
  onNewFile: () => void;
  onOpenGuide: () => void;
  onOpenExport: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (
    to: "/" | "/system-design" | "/dsa" | "/editor" | "/new",
  ) => void;
}

function DockIconButton({
  label,
  active = false,
  badge,
  dot = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  badge?: number;
  dot?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            size="icon-sm"
            variant={active ? "secondary" : "ghost"}
            aria-label={label}
            aria-pressed={active || undefined}
            onClick={onClick}
            className={cn(
              "relative size-9 rounded-md transition-colors",
              active && "ring-1 ring-primary/35",
            )}
          />
        }
      >
        {children}
        {dot && (
          <span
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary"
          />
        )}
        {typeof badge === "number" && badge > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1 font-mono text-[9px] font-semibold text-foreground ring-1 ring-border">
            {badge}
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Slim vertical side menu rail for /studio replacing the top header so the
 * canvas gets maximum screen area while keeping every feature 1 click away.
 */
export function StudioSideDock({
  activeFileName,
  nodeCount,
  edgeCount,
  fileCount,
  isPanelOpen,
  sidebarTab,
  onTogglePanelTab,
  viewMode,
  onChangeViewMode,
  isArchitectOpen,
  onToggleArchitect,
  isInspectorOpen,
  onToggleInspector,
  hasSelection,
  isAreaDrawMode,
  onToggleAreaDrawMode,
  isPlaying,
  hasSimulation,
  onTogglePlay,
  onReplaySim,
  onAutoLayout,
  onCenterView,
  onResetAllRoutes,
  onClearCanvas,
  onNewFile,
  onOpenGuide,
  onOpenExport,
  isDark,
  onToggleTheme,
  onNavigate,
}: StudioSideDockProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const runFromMenu = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <>
      <aside
        aria-label="Studio side menu"
        className="z-20 flex w-12 shrink-0 flex-col items-center justify-between overflow-y-auto border-r border-border bg-card/95 py-2.5 backdrop-blur-sm sm:w-13"
      >
        {/* Top Tool Rail */}
        <div className="flex flex-col items-center gap-1.5">
          <DockIconButton
            label="Studio Menu & Extra Features"
            active={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-4" aria-hidden="true" />
          </DockIconButton>

          <Separator className="my-0.5 w-6" />

          <DockIconButton
            label="Components Catalog (K)"
            active={isPanelOpen && sidebarTab === "components"}
            onClick={() => onTogglePanelTab("components")}
          >
            <Blocks className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="File Explorer (F)"
            active={isPanelOpen && sidebarTab === "files"}
            badge={fileCount}
            onClick={() => onTogglePanelTab("files")}
          >
            <FolderTree className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="AI System Architect"
            active={isArchitectOpen}
            onClick={onToggleArchitect}
          >
            <Sparkles className="size-4 text-primary" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="Properties Inspector (I)"
            active={isInspectorOpen}
            dot={hasSelection}
            onClick={onToggleInspector}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </DockIconButton>

          <Separator className="my-0.5 w-6" />

          {/* Quick View Mode Switchers */}
          <DockIconButton
            label="3D Isometric View (1)"
            active={viewMode === "3d-iso"}
            onClick={() => onChangeViewMode("3d-iso")}
          >
            <Box className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="3D Orbit View (2)"
            active={viewMode === "3d-orbit"}
            onClick={() => onChangeViewMode("3d-orbit")}
          >
            <Globe className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="2D Canvas View (3)"
            active={viewMode === "2d"}
            onClick={() => onChangeViewMode("2d")}
          >
            <Layers className="size-4" aria-hidden="true" />
          </DockIconButton>
        </div>

        {/* Bottom Utility Rail */}
        <div className="flex flex-col items-center gap-1.5 pt-3">
          <DockIconButton
            label="Auto-Layout Topology (L)"
            onClick={onAutoLayout}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label="Export / Import (Mermaid & JSON)"
            onClick={onOpenExport}
          >
            <Download className="size-4" aria-hidden="true" />
          </DockIconButton>

          <DockIconButton
            label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            onClick={onToggleTheme}
          >
            {isDark ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </DockIconButton>
        </div>
      </aside>

      {/* Full Extra Menu Drawer on the Left */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side="left"
          className="flex w-80 flex-col gap-0 p-0 sm:max-w-80"
        >
          <SheetHeader className="border-b border-border px-4 py-3.5">
            <div className="flex items-center gap-2.5 pr-6">
              <div className="flex size-8.5 shrink-0 items-center justify-center rounded-xl border border-border bg-background p-0.5 shadow-2xs">
                <BrandLogo className="size-6" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="truncate text-sm font-bold">
                  Studio Menu
                </SheetTitle>
                <SheetDescription className="truncate font-mono text-[11px]">
                  {activeFileName} · {nodeCount} nodes · {edgeCount} edges
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
            {/* Navigation */}
            <div className="flex flex-col gap-1.5">
              <span className="px-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Navigate
              </span>
              <div className="grid grid-cols-1 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => runFromMenu(() => onNavigate("/"))}
                  className="h-8 justify-between px-2.5 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <Home
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    Dashboard
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    runFromMenu(() => onNavigate("/system-design"))
                  }
                  className="h-8 justify-between px-2.5 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <BookOpen
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    System Design Blueprints
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => runFromMenu(() => onNavigate("/dsa"))}
                  className="h-8 justify-between px-2.5 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <Code2
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    DSA Questions
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => runFromMenu(() => onNavigate("/editor"))}
                  className="h-8 justify-between px-2.5 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <Code2
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    Code Lab Visualizer
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => runFromMenu(() => onNavigate("/new"))}
                  className="h-8 justify-between px-2.5 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <FilePlus2
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    New Sandbox Launcher
                  </span>
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>

            <Separator />

            {/* View Mode */}
            <div className="flex flex-col gap-2">
              <span className="px-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Canvas View Mode
              </span>
              <ToggleGroup
                variant="outline"
                size="sm"
                spacing={0}
                value={[viewMode]}
                onValueChange={(vals) => {
                  const next = vals[vals.length - 1] as ViewMode | undefined;
                  if (next) onChangeViewMode(next);
                }}
                className="w-full"
              >
                <ToggleGroupItem
                  value="3d-iso"
                  className="h-8 flex-1 gap-1 text-[11px]"
                >
                  <Box className="size-3.5" aria-hidden="true" />
                  3D Iso
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="3d-orbit"
                  className="h-8 flex-1 gap-1 text-[11px]"
                >
                  <Globe className="size-3.5" aria-hidden="true" />
                  3D Orbit
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="2d"
                  className="h-8 flex-1 gap-1 text-[11px]"
                >
                  <Layers className="size-3.5" aria-hidden="true" />
                  2D
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            <Separator />

            {/* AI & Panels */}
            <div className="flex flex-col gap-1.5">
              <span className="px-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Tools &amp; Panels
              </span>
              <Button
                type="button"
                variant={isArchitectOpen ? "secondary" : "ghost"}
                size="sm"
                onClick={() => runFromMenu(onToggleArchitect)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <Sparkles
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                  AI System Architect
                </span>
              </Button>
              <Button
                type="button"
                variant={
                  isPanelOpen && sidebarTab === "components"
                    ? "secondary"
                    : "ghost"
                }
                size="sm"
                onClick={() =>
                  runFromMenu(() => onTogglePanelTab("components"))
                }
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <Blocks className="size-3.5" aria-hidden="true" />
                  Components Catalog
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  K
                </Badge>
              </Button>
              <Button
                type="button"
                variant={
                  isPanelOpen && sidebarTab === "files" ? "secondary" : "ghost"
                }
                size="sm"
                onClick={() => runFromMenu(() => onTogglePanelTab("files"))}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <FolderTree className="size-3.5" aria-hidden="true" />
                  File Explorer ({fileCount})
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  F
                </Badge>
              </Button>
              <Button
                type="button"
                variant={isInspectorOpen ? "secondary" : "ghost"}
                size="sm"
                onClick={() => runFromMenu(onToggleInspector)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                  Properties Inspector
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  I
                </Badge>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onOpenGuide)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <BookOpen className="size-3.5" aria-hidden="true" />
                  Component Guide
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  H
                </Badge>
              </Button>
            </div>

            <Separator />

            {/* Canvas & Simulation Extra Features */}
            <div className="flex flex-col gap-1.5">
              <span className="px-1 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Canvas &amp; Simulation
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!hasSimulation}
                onClick={() => runFromMenu(onTogglePlay)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  {isPlaying ? (
                    <Pause className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="size-3.5" aria-hidden="true" />
                  )}
                  {isPlaying
                    ? "Pause Traffic Simulation"
                    : "Play Traffic Simulation"}
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  Space
                </Badge>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!hasSimulation}
                onClick={() => runFromMenu(onReplaySim)}
                className="h-8 justify-start gap-2 px-2.5 text-xs"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Replay Simulation
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onAutoLayout)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="size-3.5" aria-hidden="true" />
                  Auto-Layout Topology
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  L
                </Badge>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onCenterView)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <LocateFixed className="size-3.5" aria-hidden="true" />
                  Center / Fit Camera
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  C
                </Badge>
              </Button>
              <Button
                type="button"
                variant={isAreaDrawMode ? "secondary" : "ghost"}
                size="sm"
                onClick={() => runFromMenu(onToggleAreaDrawMode)}
                className="h-8 justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <SquareDashed className="size-3.5" aria-hidden="true" />
                  {isAreaDrawMode ? "Exit Zone Draw Mode" : "Draw Area Zone"}
                </span>
                <Badge
                  variant="outline"
                  className="h-4 px-1 font-mono text-[9px]"
                >
                  G
                </Badge>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onResetAllRoutes)}
                className="h-8 justify-start gap-2 px-2.5 text-xs"
              >
                <Route className="size-3.5" aria-hidden="true" />
                Reset Custom Edge Routes
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onNewFile)}
                className="h-8 justify-start gap-2 px-2.5 text-xs"
              >
                <FilePlus2 className="size-3.5" aria-hidden="true" />
                New Blank Architecture Tab
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => runFromMenu(onOpenExport)}
                className="h-8 justify-start gap-2 px-2.5 text-xs"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Export Mermaid / JSON &amp; Import
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={nodeCount === 0}
                onClick={() => runFromMenu(onClearCanvas)}
                className="h-8 justify-start gap-2 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear Canvas
              </Button>
            </div>

            <Separator />

            {/* Theme */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleTheme}
              className="h-8.5 justify-between px-3 text-xs"
            >
              <span>{isDark ? "Dark Theme" : "Light Theme"}</span>
              {isDark ? (
                <Sun className="size-3.5" aria-hidden="true" />
              ) : (
                <Moon className="size-3.5" aria-hidden="true" />
              )}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
