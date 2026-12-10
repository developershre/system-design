import type { ReactNode } from 'react'
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Globe,
  Layers,
  LayoutGrid,
  Link2,
  LocateFixed,
  Magnet,
  Minus,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SquareDashed,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { TrafficLoadControl } from '@/features/system-design/simulation/components/TrafficLoadControl'
import type { ViewMode } from '@/features/system-design/types'
import { cn } from 'cn'

interface ZoomControlProps {
  zoom: number
  onZoomOut: () => void
  onZoomReset: () => void
  onZoomIn: () => void
}

interface CanvasFloatingToolbarProps {
  viewMode: ViewMode
  onChangeViewMode: (mode: ViewMode) => void
  trafficRps: number
  onTrafficChange: (rps: number) => void
  hasSimulation: boolean
  isPlaying: boolean
  onReplaySim: () => void
  onTogglePlay: () => void
  onStepPrev: () => void
  onStepNext: () => void
  connectMode: boolean
  hasConnectSource: boolean
  onToggleConnectMode: () => void
  snapToGrid: boolean
  snapTooltip: string
  onToggleSnap: () => void
  hasNodes: boolean
  hasNodeSelection: boolean
  onCenter: () => void
  multiSelectedCount: number
  onCreateGroup: () => void
  isAreaDrawMode: boolean
  areaTooltip: string
  onToggleAreaDrawMode: () => void
  onAutoLayout: () => void
  zoomProps?: ZoomControlProps
}

function ToolbarIconButton({
  label,
  variant = 'ghost',
  active = false,
  disabled = false,
  badge,
  onClick,
  children,
}: {
  label: string
  variant?: 'default' | 'secondary' | 'ghost'
  active?: boolean
  disabled?: boolean
  badge?: number
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            size="icon-xs"
            variant={variant}
            disabled={disabled}
            aria-label={label}
            aria-pressed={active || undefined}
            onClick={onClick}
            className={cn(
              'relative size-7 rounded-lg transition-colors',
              variant === 'default'
                ? 'text-primary-foreground hover:bg-primary/85'
                : 'text-muted-foreground hover:bg-primary/10 hover:text-primary',
              active && 'bg-primary/10 text-primary ring-1 ring-primary/30 hover:bg-primary/15',
            )}
          />
        }
      >
        {children}
        {typeof badge === 'number' && badge > 0 && (
          <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[8.5px] font-semibold text-primary-foreground">
            {badge}
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

const VIEW_MODES: Array<{ mode: ViewMode; label: string; Icon: typeof Box }> = [
  { mode: '3d-iso', label: '3D Isometric View (1)', Icon: Box },
  { mode: '3d-orbit', label: '3D Orbit View (2)', Icon: Globe },
  { mode: '2d', label: '2D Canvas View (3)', Icon: Network },
]

/**
 * Shared icon-only floating toolbar with tooltips across 3D Iso, 3D Orbit, and 2D canvases.
 */
export function CanvasFloatingToolbar({
  viewMode,
  onChangeViewMode,
  trafficRps,
  onTrafficChange,
  hasSimulation,
  isPlaying,
  onReplaySim,
  onTogglePlay,
  onStepPrev,
  onStepNext,
  connectMode,
  hasConnectSource,
  onToggleConnectMode,
  snapToGrid,
  snapTooltip,
  onToggleSnap,
  hasNodes,
  hasNodeSelection,
  onCenter,
  multiSelectedCount,
  onCreateGroup,
  isAreaDrawMode,
  areaTooltip,
  onToggleAreaDrawMode,
  onAutoLayout,
  zoomProps,
}: CanvasFloatingToolbarProps) {
  const connectLabel = connectMode
    ? hasConnectSource
      ? 'Click target module to finish connection'
      : 'Pick source module to connect'
    : 'Connect modules'

  const centerLabel = hasNodeSelection
    ? 'Center selected component (C)'
    : 'Center diagram (C)'

  const groupLabel =
    multiSelectedCount > 0
      ? `Create group from ${multiSelectedCount} selected (Ctrl+G)`
      : 'Create group container (Ctrl+G)'

  return (
    <div className="pointer-events-auto flex flex-wrap items-center gap-2">
      <TrafficLoadControl trafficRps={trafficRps} onTrafficChange={onTrafficChange} />

      {/* Playback Capsule (Icons + Tooltips) */}
      <div className="inline-flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md">
        <ToolbarIconButton
          label="Replay flow from step 1"
          disabled={!hasSimulation}
          onClick={onReplaySim}
        >
          <RotateCcw className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label={isPlaying ? 'Pause simulation (Space)' : 'Play simulation (Space)'}
          variant={isPlaying ? 'secondary' : 'default'}
          active={isPlaying}
          disabled={!hasSimulation}
          onClick={onTogglePlay}
        >
          {isPlaying ? (
            <Pause className="size-4" aria-hidden="true" />
          ) : (
            <Play className="size-4" aria-hidden="true" />
          )}
        </ToolbarIconButton>

        <Separator orientation="vertical" className="mx-0.5 h-4" />

        <ToolbarIconButton
          label="Previous step"
          disabled={!hasSimulation}
          onClick={onStepPrev}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label="Next step"
          disabled={!hasSimulation}
          onClick={onStepNext}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </ToolbarIconButton>
      </div>

      {/* Canvas Tools Capsule (Icons + Tooltips) */}
      <div className="inline-flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md">
        <ToolbarIconButton
          label={connectLabel}
          variant={connectMode ? 'secondary' : 'ghost'}
          active={connectMode}
          onClick={onToggleConnectMode}
        >
          <Link2 className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label={snapTooltip}
          variant={snapToGrid ? 'secondary' : 'ghost'}
          active={snapToGrid}
          onClick={onToggleSnap}
        >
          <Magnet className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label={centerLabel}
          disabled={!hasNodes}
          onClick={onCenter}
        >
          <LocateFixed className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label={groupLabel}
          disabled={!hasNodes}
          badge={multiSelectedCount > 0 ? multiSelectedCount : undefined}
          onClick={onCreateGroup}
        >
          <Layers className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label={areaTooltip}
          variant={isAreaDrawMode ? 'secondary' : 'ghost'}
          active={isAreaDrawMode}
          onClick={onToggleAreaDrawMode}
        >
          <SquareDashed className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        <ToolbarIconButton
          label="Tidy auto-layout (L)"
          disabled={!hasNodes}
          onClick={onAutoLayout}
        >
          <LayoutGrid className="size-4" aria-hidden="true" />
        </ToolbarIconButton>

        {zoomProps && (
          <>
            <Separator orientation="vertical" className="mx-0.5 hidden h-4 sm:block" />
            <div className="hidden items-center gap-0.5 sm:inline-flex">
              <ToolbarIconButton label="Zoom out" onClick={zoomProps.onZoomOut}>
                <Minus className="size-4" aria-hidden="true" />
              </ToolbarIconButton>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={zoomProps.onZoomReset}
                      aria-label="Reset zoom to 100%"
                      className="h-7 min-w-10 px-1.5 font-mono text-[11px] font-medium tabular-nums text-muted-foreground hover:bg-primary/10 hover:text-primary"
                    />
                  }
                >
                  {Math.round(zoomProps.zoom * 100)}%
                </TooltipTrigger>
                <TooltipContent side="bottom">Reset zoom (100%)</TooltipContent>
              </Tooltip>

              <ToolbarIconButton label="Zoom in" onClick={zoomProps.onZoomIn}>
                <Plus className="size-4" aria-hidden="true" />
              </ToolbarIconButton>
            </div>
          </>
        )}
      </div>

      {/* View Mode Switcher Capsule (3D Iso / 3D Orbit / 2D — Icons + Tooltips) */}
      <div className="inline-flex items-center gap-0.5 rounded-xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md">
        {VIEW_MODES.map(({ mode, label, Icon }) => {
          const isCurrent = viewMode === mode
          return (
            <ToolbarIconButton
              key={mode}
              label={label}
              variant={isCurrent ? 'secondary' : 'ghost'}
              active={isCurrent}
              onClick={() => onChangeViewMode(mode)}
            >
              <Icon className="size-4" aria-hidden="true" />
            </ToolbarIconButton>
          )
        })}
      </div>
    </div>
  )
}
