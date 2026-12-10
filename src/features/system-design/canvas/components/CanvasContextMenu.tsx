import { useEffect, useRef } from 'react'
import {
  ArrowLeftRight,
  BookOpen,
  CopyPlus,
  GitFork,
  Layers,
  LayoutGrid,
  Link2,
  LocateFixed,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  SlidersHorizontal,
  Sparkles,
  SquareDashed,
  Trash2,
} from 'lucide-react'
import { ModuleSvgIcon } from '@/features/system-design/catalog/components/ModuleSvgIcon'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Kbd } from '@/components/ui/kbd'
import { Separator } from '@/components/ui/separator'
import { GROUP_COLOR_META, MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import { cn } from 'cn'
import type { DesignEdge, DesignGroup, DesignNode, ModuleType, Selection } from '@/features/system-design/types'

export type ContextMenuTarget =
  | { kind: 'node'; id: string }
  | { kind: 'edge'; id: string }
  | { kind: 'group'; id: string }
  | { kind: 'canvas'; x: number; y: number }

export interface ContextMenuState {
  clientX: number
  clientY: number
  target: ContextMenuTarget
}

interface CanvasContextMenuProps {
  menu: ContextMenuState | null
  onClose: () => void
  nodeById: Map<string, DesignNode>
  edges: DesignEdge[]
  groups: DesignGroup[]
  hasNodes: boolean
  isPlaying: boolean
  multiSelectedIds: string[]
  onSelect: (selection: Selection) => void
  onOpenInspector: () => void
  onOpenArchitect: () => void
  onOpenGuide: (type: ModuleType, nodeId?: string) => void
  onStartConnectFromNode: (nodeId: string) => void
  onToggleMultiSelect: (nodeId: string) => void
  onDuplicateNode: (id: string) => void
  onDeleteNode: (id: string) => void
  onDeleteMultiSelected: () => void
  onCreateGroupFromSelection: () => void
  onStartAreaDraw: () => void
  onCreateAreaAt: (x: number, y: number) => void
  onReverseEdge: (id: string) => void
  onUpdateEdge: (id: string, patch: Partial<DesignEdge>) => void
  onSplitEdge: (id: string, insertType: ModuleType) => void
  onDeleteEdge: (id: string) => void
  onDeleteGroup: (id: string) => void
  onAddNodeAt: (type: ModuleType, x: number, y: number) => void
  onCenter: (nodeId: string | null) => void
  onAutoLayout: () => void
  onTogglePlay: () => void
  onResetAllRoutes: () => void
  onClearCanvas: () => void
}

const QUICK_ADD_TYPES: ModuleType[] = [
  'service',
  'postgres_sql',
  'cache',
  'api_gateway',
  'queue',
  'n8n',
  'ai_agent',
  'aws_lambda',
]

function MenuRow({
  icon,
  label,
  shortcut,
  destructive = false,
  disabled = false,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  shortcut?: string
  destructive?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'h-7 w-full justify-between gap-3 rounded-lg px-2.5 text-left text-xs font-medium',
        destructive
          ? 'text-destructive hover:bg-destructive/10 hover:text-destructive'
          : 'text-foreground hover:bg-accent',
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 opacity-85">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      {shortcut && (
        <Kbd className="h-4 shrink-0 border border-border/80 bg-muted/70 px-1.5 font-mono text-[9.5px] text-muted-foreground">
          {shortcut}
        </Kbd>
      )}
    </Button>
  )
}

export function CanvasContextMenu({
  menu,
  onClose,
  nodeById,
  edges,
  groups,
  hasNodes,
  isPlaying,
  multiSelectedIds,
  onSelect,
  onOpenInspector,
  onOpenArchitect,
  onOpenGuide,
  onStartConnectFromNode,
  onToggleMultiSelect,
  onDuplicateNode,
  onDeleteNode,
  onDeleteMultiSelected,
  onCreateGroupFromSelection,
  onStartAreaDraw,
  onCreateAreaAt,
  onReverseEdge,
  onUpdateEdge,
  onSplitEdge,
  onDeleteEdge,
  onDeleteGroup,
  onAddNodeAt,
  onCenter,
  onAutoLayout,
  onTogglePlay,
  onResetAllRoutes,
  onClearCanvas,
}: CanvasContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('resize', onClose)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('resize', onClose)
    }
  }, [menu, onClose])

  if (!menu) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const menuWidth = 248
  const estHeight = 320
  const left = Math.max(8, Math.min(menu.clientX, vw - menuWidth - 10))
  const top = Math.max(56, Math.min(menu.clientY, vh - estHeight - 10))

  const run = (fn: () => void) => {
    fn()
    onClose()
  }

  const target = menu.target
  const node = target.kind === 'node' ? nodeById.get(target.id) : undefined
  const edge = target.kind === 'edge' ? edges.find((e) => e.id === target.id) : undefined
  const group = target.kind === 'group' ? groups.find((g) => g.id === target.id) : undefined

  return (
    <Card
      ref={menuRef}
      role="menu"
      onContextMenu={(e) => e.preventDefault()}
      style={{ left, top, width: menuWidth }}
      className="fixed z-50 gap-0 rounded-xl border border-border bg-card/95 p-1.5 shadow-xl backdrop-blur-md animate-in fade-in-0 zoom-in-95"
    >
      {node && (
        <>
          <div className="mb-1 flex items-center gap-2 border-b border-border/70 px-2 py-1.5">
            <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md', MODULE_MAP[node.type].badgeClass)}>
              <ModuleSvgIcon type={node.type} className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-foreground">{node.name}</div>
              <div className="truncate text-[10px] text-muted-foreground">
                {MODULE_MAP[node.type].label}
              </div>
            </div>
          </div>

          <MenuRow
            icon={<Link2 className="size-3.5" />}
            label="Connect from here"
            onClick={() => run(() => onStartConnectFromNode(node.id))}
          />
          <MenuRow
            icon={<CopyPlus className="size-3.5" />}
            label="Duplicate"
            shortcut="Ctrl+D"
            onClick={() => run(() => onDuplicateNode(node.id))}
          />
          <MenuRow
            icon={<LocateFixed className="size-3.5" />}
            label="Center on module"
            shortcut="C"
            onClick={() => run(() => onCenter(node.id))}
          />
          <MenuRow
            icon={<Layers className="size-3.5" />}
            label={
              multiSelectedIds.length >= 2
                ? `Group ${multiSelectedIds.length} selected`
                : multiSelectedIds.includes(node.id)
                  ? 'Remove from multi-select'
                  : 'Add to multi-select'
            }
            shortcut={multiSelectedIds.length >= 2 ? 'Ctrl+G' : 'Shift+Click'}
            onClick={() =>
              run(() => {
                if (multiSelectedIds.length >= 2) {
                  onCreateGroupFromSelection()
                } else {
                  onToggleMultiSelect(node.id)
                }
              })
            }
          />
          <MenuRow
            icon={<SlidersHorizontal className="size-3.5" />}
            label="Customize behavior & memory"
            shortcut="I"
            onClick={() =>
              run(() => {
                onSelect({ kind: 'node', id: node.id })
                onOpenInspector()
              })
            }
          />
          <MenuRow
            icon={<BookOpen className="size-3.5" />}
            label="Component info & guide"
            shortcut="H"
            onClick={() => run(() => onOpenGuide(node.type, node.id))}
          />

          <Separator className="my-1" />

          {multiSelectedIds.length >= 2 && (
            <MenuRow
              icon={<Trash2 className="size-3.5" />}
              label={`Delete ${multiSelectedIds.length} selected`}
              shortcut="Del"
              destructive
              onClick={() => run(onDeleteMultiSelected)}
            />
          )}
          <MenuRow
            icon={<Trash2 className="size-3.5" />}
            label="Delete module"
            shortcut="Del"
            destructive
            onClick={() => run(() => onDeleteNode(node.id))}
          />
        </>
      )}

      {edge && (
        <>
          <div className="mb-1 border-b border-border/70 px-2 py-1.5">
            <div className="truncate text-xs font-semibold text-foreground">
              {(nodeById.get(edge.from)?.name ?? edge.from)}{' '}
              {edge.bidirectional ? '↔' : '→'}{' '}
              {nodeById.get(edge.to)?.name ?? edge.to}
            </div>
            <div className="truncate font-mono text-[10px] text-muted-foreground">
              {edge.label || 'Connection'}
            </div>
          </div>

          <MenuRow
            icon={<ArrowLeftRight className="size-3.5" />}
            label={edge.bidirectional ? 'Make one-way' : 'Make bidirectional'}
            onClick={() =>
              run(() =>
                onUpdateEdge(edge.id, { bidirectional: !edge.bidirectional }),
              )
            }
          />
          <MenuRow
            icon={<ArrowLeftRight className="size-3.5" />}
            label="Reverse direction"
            shortcut="R"
            onClick={() => run(() => onReverseEdge(edge.id))}
          />
          <MenuRow
            icon={<Route className="size-3.5" />}
            label={edge.routeBend === 'flip' ? 'Unflip bend' : 'Flip bend'}
            shortcut="F"
            onClick={() =>
              run(() =>
                onUpdateEdge(edge.id, {
                  routeBend: edge.routeBend === 'flip' ? 'auto' : 'flip',
                }),
              )
            }
          />
          <MenuRow
            icon={<RotateCcw className="size-3.5" />}
            label="Reset path"
            disabled={!edge.waypoint && edge.routeBend !== 'flip'}
            onClick={() =>
              run(() =>
                onUpdateEdge(edge.id, { waypoint: undefined, routeBend: undefined }),
              )
            }
          />

          <Separator className="my-1" />
          <div className="px-2 py-1">
            <div className="mb-1 flex items-center gap-1 font-mono text-[9.5px] text-muted-foreground uppercase">
              <GitFork className="size-3" />
              Insert in middle
            </div>
            <div className="flex flex-wrap gap-1">
              {(['cache', 'load_balancer', 'queue'] as ModuleType[]).map((mType) => (
                <Button
                  key={mType}
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => run(() => onSplitEdge(edge.id, mType))}
                  className="h-6 px-1.5 text-[10px]"
                >
                  + {MODULE_MAP[mType].label}
                </Button>
              ))}
            </div>
          </div>

          <Separator className="my-1" />
          <MenuRow
            icon={<Trash2 className="size-3.5" />}
            label="Delete connection"
            shortcut="Del"
            destructive
            onClick={() => run(() => onDeleteEdge(edge.id))}
          />
        </>
      )}

      {group && (
        <>
          <div className="mb-1 flex items-center gap-2 border-b border-border/70 px-2 py-1.5">
            <span
              className={cn(
                'size-3 shrink-0 rounded-full',
                GROUP_COLOR_META[group.color].swatchClass,
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-foreground">{group.name}</div>
              <div className="text-[10px] text-muted-foreground">
                {group.nodeIds.filter((id) => nodeById.has(id)).length} components
              </div>
            </div>
          </div>

          <MenuRow
            icon={<LocateFixed className="size-3.5" />}
            label="Center on group"
            shortcut="C"
            onClick={() => run(() => onCenter(group.nodeIds[0] ?? null))}
          />
          <MenuRow
            icon={<SlidersHorizontal className="size-3.5" />}
            label="Edit group & members"
            onClick={() =>
              run(() => {
                onSelect({ kind: 'group', id: group.id })
                onOpenInspector()
              })
            }
          />
          <Separator className="my-1" />
          <MenuRow
            icon={<Trash2 className="size-3.5" />}
            label="Ungroup components"
            shortcut="Del"
            destructive
            onClick={() => run(() => onDeleteGroup(group.id))}
          />
        </>
      )}

      {target.kind === 'canvas' && (
        <>
          <div className="mb-1 px-2 py-1 font-mono text-[9.5px] font-semibold tracking-wider text-muted-foreground uppercase">
            Quick Add Here
          </div>
          <div className="mb-1.5 grid grid-cols-2 gap-1 px-1">
            {QUICK_ADD_TYPES.map((t) => (
              <Button
                key={t}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => run(() => onAddNodeAt(t, target.x, target.y))}
                className="h-7 justify-start gap-1.5 px-2 text-[10.5px]"
              >
                <Plus className="size-2.5 shrink-0 text-primary" />
                <ModuleSvgIcon type={t} className="size-3 text-muted-foreground" />
                <span className="truncate">{MODULE_MAP[t].label}</span>
              </Button>
            ))}
          </div>

          <Separator className="my-1" />

          <MenuRow
            icon={<SquareDashed className="size-3.5" />}
            label="Draw group area"
            shortcut="G"
            onClick={() => run(onStartAreaDraw)}
          />
          <MenuRow
            icon={<Layers className="size-3.5" />}
            label="Create group zone here"
            onClick={() => run(() => onCreateAreaAt(target.x - 90, target.y - 70))}
          />
          <MenuRow
            icon={<Sparkles className="size-3.5" />}
            label="Generate with AI"
            onClick={() => run(onOpenArchitect)}
          />
          <MenuRow
            icon={<LayoutGrid className="size-3.5" />}
            label="Tidy layout"
            shortcut="L"
            disabled={!hasNodes}
            onClick={() => run(onAutoLayout)}
          />
          <MenuRow
            icon={<LocateFixed className="size-3.5" />}
            label="Center diagram"
            shortcut="C"
            disabled={!hasNodes}
            onClick={() => run(() => onCenter(null))}
          />
          <MenuRow
            icon={isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            label={isPlaying ? 'Pause simulation' : 'Play simulation'}
            shortcut="Space"
            disabled={!hasNodes}
            onClick={() => run(onTogglePlay)}
          />
          {edges.some((e) => e.waypoint || e.routeBend === 'flip') && (
            <MenuRow
              icon={<RotateCcw className="size-3.5" />}
              label="Reset custom wire paths"
              onClick={() => run(onResetAllRoutes)}
            />
          )}
          {hasNodes && (
            <>
              <Separator className="my-1" />
              <MenuRow
                icon={<Trash2 className="size-3.5" />}
                label="Clear board"
                destructive
                onClick={() => run(onClearCanvas)}
              />
            </>
          )}
        </>
      )}
    </Card>
  )
}
