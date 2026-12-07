import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  CopyPlus,
  GitFork,
  Layers,
  LayoutGrid,
  LocateFixed,
  Plus,
  RotateCcw,
  Route,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react'
import { ComponentPreview3D } from '@/components/ComponentPreview3D'
import { ModuleInfoCard } from '@/components/ModuleInfoCard'
import { ModuleSvgIcon } from '@/components/ModuleSvgIcon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { GROUP_COLOR_META, MODULE_DEFINITIONS, MODULE_MAP } from '@/lib/modules'
import type { SimulationReport } from '@/lib/simulator'
import { cn } from 'cn'
import type {
  DesignEdge,
  DesignGroup,
  DesignNode,
  GroupColorId,
  ModuleType,
  Selection,
} from '@/types/design'

interface InspectorPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedNode: DesignNode | null
  selectedEdge: DesignEdge | null
  selectedGroup: DesignGroup | null
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  nodeById: Map<string, DesignNode>
  simulation: SimulationReport
  onSelect: (selection: Selection) => void
  onUpdateNode: (id: string, patch: Partial<DesignNode>) => void
  onDuplicateNode: (id: string) => void
  onDeleteNode: (id: string) => void
  onUpdateEdge: (id: string, patch: Partial<DesignEdge>) => void
  onReverseEdge: (id: string) => void
  onSplitEdge: (id: string, type: ModuleType) => void
  onCreateEdge: (fromId: string, toId: string) => void
  onDeleteEdge: (id: string) => void
  onCreateGroup: () => void
  onUpdateGroup: (id: string, patch: Partial<DesignGroup>) => void
  onDeleteGroup: (id: string) => void
  onAutoLayout: () => void
  onCenterNode: (nodeId: string | null) => void
  onQuickFixBottleneck: (nodeId: string, addType: ModuleType) => void
  onOpenGuide: (type: ModuleType, nodeId?: string) => void
  onResetAllRoutes: () => void
  onClearCanvas: () => void
}

const PROTOCOL_SUGGESTIONS = ['REST', 'gRPC', 'GraphQL', 'WebSocket', 'Async events', 'SQL', 'Cache']

export function InspectorPanel({
  open,
  onOpenChange,
  selectedNode,
  selectedEdge,
  selectedGroup,
  nodes,
  edges,
  groups,
  nodeById,
  simulation,
  onSelect,
  onUpdateNode,
  onDuplicateNode,
  onDeleteNode,
  onUpdateEdge,
  onReverseEdge,
  onSplitEdge,
  onCreateEdge,
  onDeleteEdge,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAutoLayout,
  onCenterNode,
  onQuickFixBottleneck,
  onOpenGuide,
  onResetAllRoutes,
  onClearCanvas,
}: InspectorPanelProps) {
  const [dirQuery, setDirQuery] = useState('')

  const nodeTelemetry = selectedNode ? simulation.nodeTelemetry[selectedNode.id] : undefined

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return []
    return edges.filter((e) => e.from === selectedNode.id || e.to === selectedNode.id)
  }, [selectedNode, edges])

  const branchTargets = useMemo(() => {
    if (!selectedEdge) return []
    return nodes.filter(
      (n) =>
        n.id !== selectedEdge.from &&
        n.id !== selectedEdge.to &&
        !edges.some((e) => e.from === selectedEdge.from && e.to === n.id),
    )
  }, [selectedEdge, edges, nodes])

  const filteredDirectory = useMemo(() => {
    const q = dirQuery.trim().toLowerCase()
    if (!q) return nodes
    return nodes.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        MODULE_MAP[n.type].label.toLowerCase().includes(q),
    )
  }, [dirQuery, nodes])

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={false}>
      <SheetContent
        side="right"
        showOverlay={false}
        className="top-13 h-[calc(100dvh-3.25rem)] w-80 border-l border-border bg-card/95 p-0 backdrop-blur-md sm:max-w-xs"
      >
        <SheetHeader className="border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 pr-6">
            <SheetTitle className="text-xs font-semibold tracking-wider uppercase">
              {selectedNode
                ? 'Module Inspector'
                : selectedEdge
                  ? 'Connection Inspector'
                  : selectedGroup
                    ? 'Group Inspector'
                    : 'Board Explorer'}
            </SheetTitle>
            {selectedNode && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <ComponentPreview3D type={selectedNode.type} className="size-3.5" />
                {MODULE_MAP[selectedNode.type].label}
              </Badge>
            )}
            {selectedGroup && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Layers className="size-3" />
                {selectedGroup.nodeIds.filter((id) => nodeById.has(id)).length} modules
              </Badge>
            )}
          </div>
          <SheetDescription className="text-[11px]">
            {selectedNode
              ? 'Modify module properties, inspect links, or view usage guide.'
              : selectedEdge
                ? 'Edit protocol, arrange path, split, or reverse flow.'
                : selectedGroup
                  ? 'Rename this zone, pick a color, or add/remove components.'
                  : 'Create component groups, jump to modules, or tidy layout.'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {selectedNode ? (
            <div className="space-y-3.5">
              {nodeTelemetry && nodeTelemetry.health !== 'healthy' && (
                <div
                  className={cn(
                    'space-y-2 rounded-lg border p-2.5 text-xs',
                    nodeTelemetry.health === 'bottleneck'
                      ? 'border-destructive/40 bg-destructive/10 text-destructive'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
                  )}
                >
                  <div className="flex items-start gap-1.5 font-medium">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                    <span>{nodeTelemetry.reason}</span>
                  </div>
                  {(selectedNode.type === 'database' ||
                    selectedNode.type === 'aws_rds' ||
                    selectedNode.type === 'service' ||
                    selectedNode.type === 'aws_ec2' ||
                    selectedNode.type === 'docker') && (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      className="w-full gap-1 text-[11px]"
                      onClick={() =>
                        onQuickFixBottleneck(
                          selectedNode.id,
                          selectedNode.type === 'database' || selectedNode.type === 'aws_rds'
                            ? 'cache'
                            : 'load_balancer',
                        )
                      }
                    >
                      <Wrench className="size-3" />
                      {selectedNode.type === 'database' || selectedNode.type === 'aws_rds'
                        ? 'Quick Fix: Add & wire Cache'
                        : 'Quick Fix: Add Load Balancer'}
                    </Button>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="node-name" className="text-xs font-medium text-foreground">
                  Name
                </label>
                <Input
                  id="node-name"
                  value={selectedNode.name}
                  onChange={(e) => onUpdateNode(selectedNode.id, { name: e.target.value })}
                  placeholder="Module name"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">3D Shape / Type</label>
                <Select
                  value={selectedNode.type}
                  onValueChange={(value) => {
                    if (value) {
                      onUpdateNode(selectedNode.id, { type: value as ModuleType })
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>
                      {(val: string) => {
                        const modType = val as ModuleType
                        const def = MODULE_MAP[modType]
                        return def ? (
                          <span className="inline-flex items-center gap-1.5">
                            <ModuleSvgIcon type={modType} className="size-3.5 text-muted-foreground" />
                            <span>{def.label}</span>
                          </span>
                        ) : (
                          val
                        )
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {MODULE_DEFINITIONS.map((def) => (
                      <SelectItem key={def.type} value={def.type}>
                        <ModuleSvgIcon type={def.type} className="size-3.5 text-muted-foreground" />
                        <span>{def.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  {MODULE_MAP[selectedNode.type].role}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">
                  Component guide &amp; use
                </span>
                <ModuleInfoCard
                  type={selectedNode.type}
                  onOpenGuide={() => onOpenGuide(selectedNode.type, selectedNode.id)}
                  className="border-border/70 bg-muted/35 p-2.5 shadow-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="node-desc" className="text-xs font-medium text-foreground">
                  Notes
                </label>
                <Textarea
                  id="node-desc"
                  rows={3}
                  value={selectedNode.desc}
                  onChange={(e) => onUpdateNode(selectedNode.id, { desc: e.target.value })}
                  placeholder="Responsibilities, tech choices, scaling notes..."
                />
              </div>

              {/* Connected Links Explorer */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">
                  Connections ({connectedEdges.length})
                </span>
                {connectedEdges.length > 0 ? (
                  <div className="space-y-1">
                    {connectedEdges.map((edge) => {
                      const isOutgoing = edge.from === selectedNode.id
                      const peerId = isOutgoing ? edge.to : edge.from
                      const peerName = nodeById.get(peerId)?.name ?? peerId
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => onSelect({ kind: 'edge', id: edge.id })}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-left text-[11px] transition-colors hover:border-primary/40 hover:bg-accent"
                        >
                          <span className="truncate font-medium text-foreground">
                            {isOutgoing ? `→ ${peerName}` : `← ${peerName}`}
                          </span>
                          {edge.label && (
                            <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
                              {edge.label}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    No connections yet. Drag the + port on this component onto another.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => onCenterNode(selectedNode.id)}
                >
                  <LocateFixed className="size-3.5" />
                  Center
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => onDuplicateNode(selectedNode.id)}
                >
                  <CopyPlus className="size-3.5" />
                  Duplicate
                </Button>
              </div>

              <Separator />

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => onDeleteNode(selectedNode.id)}
              >
                <Trash2 className="size-3.5" />
                Delete module
              </Button>
            </div>
          ) : selectedEdge ? (
            <div className="space-y-3.5">
              <div className="rounded-lg border border-border bg-background p-2.5 text-xs">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Direction</span>
                  <Badge variant="outline" className="font-mono text-[9.5px]">
                    {simulation.edgePacketKinds[selectedEdge.id] ?? 'request'}
                  </Badge>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 font-medium text-foreground">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect({ kind: 'node', id: selectedEdge.from })
                      onCenterNode(selectedEdge.from)
                    }}
                    className="truncate hover:text-primary hover:underline"
                  >
                    {nodeById.get(selectedEdge.from)?.name ?? selectedEdge.from}
                  </button>
                  <span className="shrink-0 text-muted-foreground">→</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect({ kind: 'node', id: selectedEdge.to })
                      onCenterNode(selectedEdge.to)
                    }}
                    className="truncate hover:text-primary hover:underline"
                  >
                    {nodeById.get(selectedEdge.to)?.name ?? selectedEdge.to}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edge-label" className="text-xs font-medium text-foreground">
                  Label (protocol / payload)
                </label>
                <Input
                  id="edge-label"
                  value={selectedEdge.label}
                  onChange={(e) => onUpdateEdge(selectedEdge.id, { label: e.target.value })}
                  placeholder="e.g. REST, gRPC, events"
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {PROTOCOL_SUGGESTIONS.map((proto) => (
                    <button
                      key={proto}
                      type="button"
                      onClick={() => onUpdateEdge(selectedEdge.id, { label: proto })}
                      className="rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    >
                      {proto}
                    </button>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => onReverseEdge(selectedEdge.id)}
              >
                <ArrowLeftRight className="size-3.5" />
                Reverse direction
              </Button>

              <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Route className="size-3.5 text-primary" />
                    Arrange connector path
                  </div>
                  {(selectedEdge.waypoint || selectedEdge.routeBend === 'flip') && (
                    <Badge variant="secondary" className="text-[10px]">
                      Custom
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Drag the connector line, label, or midpoint handle on the board to route around
                  components.
                </p>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    variant={selectedEdge.routeBend === 'flip' ? 'default' : 'outline'}
                    size="xs"
                    className="flex-1 gap-1 text-[11px]"
                    onClick={() =>
                      onUpdateEdge(selectedEdge.id, {
                        routeBend: selectedEdge.routeBend === 'flip' ? 'auto' : 'flip',
                      })
                    }
                  >
                    <Route className="size-3" />
                    {selectedEdge.routeBend === 'flip' ? 'Bend: Flipped' : 'Flip bend'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="gap-1 text-[11px]"
                    disabled={!selectedEdge.waypoint && selectedEdge.routeBend !== 'flip'}
                    onClick={() =>
                      onUpdateEdge(selectedEdge.id, {
                        waypoint: undefined,
                        routeBend: undefined,
                      })
                    }
                  >
                    <RotateCcw className="size-3" />
                    Reset path
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <GitFork className="size-3.5 text-primary" />
                  Split &amp; insert component
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Insert a module in the middle, or drag the <strong>+</strong> handle on the line
                  to branch.
                </p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {(
                    [
                      'load_balancer',
                      'api_gateway',
                      'cache',
                      'queue',
                      'aws_lambda',
                      'docker',
                      'n8n',
                    ] as ModuleType[]
                  ).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onSplitEdge(selectedEdge.id, t)}
                      className="rounded-md border border-border bg-background px-2 py-1 text-[10.5px] font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-accent"
                    >
                      + {MODULE_MAP[t].label}
                    </button>
                  ))}
                </div>
              </div>

              {branchTargets.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Branch from {nodeById.get(selectedEdge.from)?.name} to:
                  </span>
                  <div className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                    {branchTargets.map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => onCreateEdge(selectedEdge.from, target.id)}
                        className="rounded-md border border-border bg-background px-2 py-0.5 text-[10.5px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      >
                        + {target.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Separator />

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => onDeleteEdge(selectedEdge.id)}
              >
                <Trash2 className="size-3.5" />
                Delete connection
              </Button>
            </div>
          ) : selectedGroup ? (
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="group-name" className="text-xs font-medium text-foreground">
                  Group name
                </label>
                <Input
                  id="group-name"
                  value={selectedGroup.name}
                  onChange={(e) => onUpdateGroup(selectedGroup.id, { name: e.target.value })}
                  placeholder="e.g. AWS VPC, Core Services, Data Tier"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">Zone color</span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(GROUP_COLOR_META) as GroupColorId[]).map((colorId) => {
                    const meta = GROUP_COLOR_META[colorId]
                    const active = selectedGroup.color === colorId
                    return (
                      <button
                        key={colorId}
                        type="button"
                        onClick={() => onUpdateGroup(selectedGroup.id, { color: colorId })}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors',
                          active
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <span className={cn('size-2.5 rounded-full', meta.swatchClass)} />
                        {meta.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-foreground">
                  Components in group ({selectedGroup.nodeIds.filter((id) => nodeById.has(id)).length})
                </span>
                <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                  {nodes.map((node) => {
                    const included = selectedGroup.nodeIds.includes(node.id)
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          const nextIds = included
                            ? selectedGroup.nodeIds.filter((id) => id !== node.id)
                            : [...selectedGroup.nodeIds, node.id]
                          onUpdateGroup(selectedGroup.id, { nodeIds: nextIds })
                        }}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors',
                          included
                            ? 'border-primary/50 bg-primary/5 text-foreground'
                            : 'border-border/70 bg-background text-muted-foreground hover:border-border hover:text-foreground',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded border',
                            included
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/40',
                          )}
                        >
                          {included && <Check className="size-3" />}
                        </span>
                        <ComponentPreview3D type={node.type} className="size-5 shrink-0" />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {node.name}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-1.5"
                disabled={selectedGroup.nodeIds.length === 0}
                onClick={() => onCenterNode(selectedGroup.nodeIds[0] ?? null)}
              >
                <LocateFixed className="size-3.5" />
                Center on group
              </Button>

              <Separator />

              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => onDeleteGroup(selectedGroup.id)}
              >
                <Trash2 className="size-3.5" />
                Ungroup components
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 rounded-lg border border-border bg-background p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Components</span>
                  <span className="font-medium tabular-nums">{nodes.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Connections</span>
                  <span className="font-medium tabular-nums">{edges.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Groups</span>
                  <span className="font-medium tabular-nums">{groups.length}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Component groups ({groups.length})
                  </span>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    className="h-6 gap-1 px-2 text-[11px]"
                    disabled={nodes.length === 0}
                    onClick={onCreateGroup}
                  >
                    <Plus className="size-3" />
                    New group
                  </Button>
                </div>
                {groups.length > 0 ? (
                  <div className="space-y-1">
                    {groups.map((g) => {
                      const theme = GROUP_COLOR_META[g.color]
                      const count = g.nodeIds.filter((id) => nodeById.has(id)).length
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => onSelect({ kind: 'group', id: g.id })}
                          className="flex w-full items-center justify-between gap-2 rounded-lg border border-border/80 bg-background px-2.5 py-1.5 text-left text-xs transition-colors hover:border-primary/40 hover:bg-accent"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className={cn('size-2.5 shrink-0 rounded-full', theme.swatchClass)} />
                            <span className="truncate font-medium text-foreground">{g.name}</span>
                          </div>
                          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                            {count} items
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Shift+click multiple components on the canvas or click New group to bundle them
                    into a container zone.
                  </p>
                )}
              </div>

              <Separator />

              <div className="flex gap-2">
                <Button
                  type="button"
                  className="flex-1 gap-1.5"
                  onClick={onAutoLayout}
                  disabled={nodes.length === 0}
                >
                  <LayoutGrid className="size-3.5" />
                  Auto-layout
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => onCenterNode(null)}
                  disabled={nodes.length === 0}
                >
                  <LocateFixed className="size-3.5" />
                  Center
                </Button>
              </div>

              {edges.some((e) => e.waypoint || e.routeBend === 'flip') && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5 text-xs"
                  onClick={onResetAllRoutes}
                >
                  <RotateCcw className="size-3.5" />
                  Reset all custom connector paths
                </Button>
              )}

              <Separator />

              <div className="space-y-2">
                <span className="text-xs font-semibold text-foreground">
                  Modules on board ({nodes.length})
                </span>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={dirQuery}
                    onChange={(e) => setDirQuery(e.target.value)}
                    placeholder="Jump to module..."
                    className="h-8 pl-8 text-xs"
                  />
                </div>
                <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
                  {filteredDirectory.map((node) => {
                    const telemetry = simulation.nodeTelemetry[node.id]
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          onSelect({ kind: 'node', id: node.id })
                          onCenterNode(node.id)
                        }}
                        className="flex w-full items-center gap-2 rounded-lg border border-border/80 bg-background px-2 py-1.5 text-left transition-colors hover:border-primary/40 hover:bg-accent"
                      >
                        <ComponentPreview3D type={node.type} className="size-6 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-medium text-foreground">
                            {node.name}
                          </div>
                          <div className="truncate text-[10px] text-muted-foreground">
                            {MODULE_MAP[node.type].label}
                          </div>
                        </div>
                        {telemetry && telemetry.health !== 'healthy' && (
                          <span
                            title={telemetry.reason}
                            className={cn(
                              'size-2 shrink-0 rounded-full',
                              telemetry.health === 'bottleneck'
                                ? 'bg-destructive'
                                : 'bg-amber-500',
                            )}
                          />
                        )}
                      </button>
                    )
                  })}
                  {filteredDirectory.length === 0 && (
                    <p className="py-3 text-center text-[11px] text-muted-foreground">
                      No matching modules
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full text-xs text-muted-foreground"
                onClick={onClearCanvas}
                disabled={nodes.length === 0}
              >
                Clear board
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
