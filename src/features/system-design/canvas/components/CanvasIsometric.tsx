import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  LayoutGrid,
  Link2,
  LocateFixed,
  Magnet,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SquareDashed,
  Zap,
} from 'lucide-react'
<<<<<<< HEAD:src/features/system-design/canvas/components/CanvasIsometric.tsx
import { IsometricNodeGraphic } from '@/features/system-design/canvas/components/IsometricNodeGraphic'
import type { ContextMenuState } from '@/features/system-design/canvas/components/CanvasContextMenu'
import { ModuleInfoCard } from '@/features/system-design/catalog/components/ModuleInfoCard'
import { PacketLegend } from '@/features/system-design/canvas/components/PacketLegend'
import { TrafficLoadControl } from '@/features/system-design/simulation/components/TrafficLoadControl'
=======
import { IsometricNodeGraphic } from '@/components/IsometricNodeGraphic'
import type { ContextMenuState } from '@/components/CanvasContextMenu'
import { ModuleInfoCard } from '@/components/ModuleInfoCard'
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/CanvasIsometric.tsx
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  resolveFreeCenterPoint,
  samplePolylineAt,
  type LabelRect,
} from '@/features/system-design/canvas/lib/labelLayout'
import { computeGroupBox, NODE_HEIGHT, NODE_WIDTH } from '@/features/system-design/canvas/lib/layout'
import { summarizeNodeConfig } from '@/features/system-design/catalog/lib/componentConfig'
import { GROUP_COLOR_META } from '@/features/system-design/catalog/lib/modules'
import { computeIsometricRoutes, type Point2D } from '@/features/system-design/canvas/lib/routing'
import type { PacketKind, SimulationReport } from '@/features/system-design/simulation/lib/simulator'
import { cn } from 'cn'
import type { DesignEdge, DesignGroup, DesignNode, GroupBounds, ModuleType, Selection } from '@/types/design'

interface CanvasIsometricProps {
  nodes: DesignNode[]
  edges: DesignEdge[]
  groups: DesignGroup[]
  selection: Selection
  multiSelectedIds: string[]
  onSelect: (selection: Selection) => void
  onToggleMultiSelect: (nodeId: string) => void
  onClearMultiSelect: () => void
  onCreateGroupFromSelection: () => void
  isAreaDrawMode: boolean
  onToggleAreaDrawMode: (next?: boolean) => void
  onCreateGroupFromArea: (bounds: GroupBounds) => void
  onUpdateGroup: (id: string, patch: Partial<DesignGroup>) => void
  onMoveNode: (id: string, x: number, y: number) => void
  onMoveGroup: (groupId: string, dx: number, dy: number) => void
  onDropNewNode: (type: ModuleType, x: number, y: number) => void
  onCreateEdge: (fromId: string, toId: string) => void
  onUpdateEdge: (id: string, patch: Partial<DesignEdge>) => void
  viewportCenterRef: React.RefObject<() => { x: number; y: number }>
  centerRequest: { nodeId: string | null; nonce: number } | null
  connectRequest?: { nodeId: string; nonce: number } | null
  simulation: SimulationReport
  isSimActive: boolean
  isPlaying: boolean
  activeStepIndex: number
  onTogglePlay: () => void
  onStepPrev: () => void
  onStepNext: () => void
  onReplaySim: () => void
  onAutoLayout: () => void
  onOpenArchitect?: () => void
  onOpenContextMenu: (menu: ContextMenuState) => void
  isDark: boolean
}

interface DragState {
  nodeId: string
  startPointerX: number
  startPointerY: number
  startNodeX: number
  startNodeY: number
}

interface ConnectState {
  fromId: string
  startX: number
  startY: number
  currentX: number
  currentY: number
}

interface PanState {
  startPointerX: number
  startPointerY: number
  startPanX: number
  startPanY: number
  moved: number
}

interface EdgeDragState {
  edgeId: string
  startClientX: number
  startClientY: number
  moved: number
}

interface GroupDragState {
  groupId: string
  lastClientX: number
  lastClientY: number
}

interface AreaDrawState {
  startX: number
  startY: number
  currentX: number
  currentY: number
}

interface GroupResizeState {
  groupId: string
  startClientX: number
  startClientY: number
  left: number
  top: number
  startWidth: number
  startHeight: number
}

const ISO_ORIGIN_X = 190
const ISO_ORIGIN_Y = 140
const ISO_SCALE_X = 1.02
const ISO_SCALE_Y = 0.88
const TILE_HALF_W = 60
const TILE_HALF_H = 40
const GRID_STEP = 48

function nodeToScreenCenter(node: DesignNode): { cx: number; cy: number } {
  return {
    cx: ISO_ORIGIN_X + node.x * ISO_SCALE_X,
    cy: ISO_ORIGIN_Y + node.y * ISO_SCALE_Y,
  }
}

function screenCenterToNodeCoords(cx: number, cy: number): { x: number; y: number } {
  return {
    x: Math.round((cx - ISO_ORIGIN_X) / ISO_SCALE_X),
    y: Math.round((cy - ISO_ORIGIN_Y) / ISO_SCALE_Y),
  }
}

function screenRectToCanonicalBounds(
  screenLeft: number,
  screenTop: number,
  screenWidth: number,
  screenHeight: number,
): GroupBounds {
  return {
    x: Math.round((screenLeft - ISO_ORIGIN_X) / ISO_SCALE_X + NODE_WIDTH / 2),
    y: Math.round((screenTop - ISO_ORIGIN_Y) / ISO_SCALE_Y + NODE_HEIGHT / 2),
    width: Math.max(160, Math.round(screenWidth / ISO_SCALE_X)),
    height: Math.max(100, Math.round(screenHeight / ISO_SCALE_Y)),
  }
}

function snapScreenCenterToIsoGrid(cx: number, cy: number): { cx: number; cy: number } {
  // 2:1 isometric grid coordinates: a = cx + 2*cy, b = cx - 2*cy
  const a = Math.round((cx + 2 * cy) / GRID_STEP) * GRID_STEP
  const b = Math.round((cx - 2 * cy) / GRID_STEP) * GRID_STEP
  return {
    cx: (a + b) / 2,
    cy: (a - b) / 4,
  }
}

function buildStraightIsoPreview(sx: number, sy: number, ex: number, ey: number): string {
  const vx = ex - sx
  const vy = ey - sy
  const va = (vx + 2 * vy) / 2
  const vb = (vx - 2 * vy) / 2
  if (Math.abs(va) < 4 || Math.abs(vb) < 4) {
    return `M ${sx} ${sy} L ${ex} ${ey}`
  }
  const corner =
    Math.abs(va) >= Math.abs(vb)
      ? { x: sx + va, y: sy + va * 0.5 }
      : { x: sx + vb, y: sy - vb * 0.5 }
  return `M ${sx} ${sy} L ${corner.x} ${corner.y} L ${ex} ${ey}`
}

function renderPacketGlyph(kind: PacketKind) {
  switch (kind) {
    case 'request':
      return <circle r={5} fill="#F97316" stroke="#1E293B" strokeWidth={1.4} />
    case 'response':
      return <circle r={5} fill="#4ADE80" stroke="#1E293B" strokeWidth={1.4} />
    case 'pull_query':
      return <circle r={5} fill="#FBBF24" stroke="#1E293B" strokeWidth={1.4} />
    case 'write':
      return (
        <rect
          x={-4.5}
          y={-4.5}
          width={9}
          height={9}
          rx={2}
          fill="#6D28D9"
          stroke="#1E293B"
          strokeWidth={1.3}
        />
      )
    case 'async_job':
      return (
        <rect
          x={-4.5}
          y={-4.5}
          width={9}
          height={9}
          rx={2}
          fill="#EAB308"
          stroke="#1E293B"
          strokeWidth={1.3}
        />
      )
    case 'failed':
      return <circle r={5.5} fill="#EF4444" stroke="#FFFFFF" strokeWidth={1.5} />
  }
}

export function CanvasIsometric({
  nodes,
  edges,
  groups,
  selection,
  multiSelectedIds,
  onSelect,
  onToggleMultiSelect,
  onClearMultiSelect,
  onCreateGroupFromSelection,
  isAreaDrawMode,
  onToggleAreaDrawMode,
  onCreateGroupFromArea,
  onUpdateGroup,
  onMoveNode,
  onMoveGroup,
  onDropNewNode,
  onCreateEdge,
  onUpdateEdge,
  viewportCenterRef,
  centerRequest,
  connectRequest,
  simulation,
  isSimActive,
  isPlaying,
  activeStepIndex,
  onTogglePlay,
  onStepPrev,
  onStepNext,
  onReplaySim,
  onAutoLayout,
  onOpenArchitect,
  onOpenContextMenu,
  isDark,
}: CanvasIsometricProps) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [panState, setPanState] = useState<PanState | null>(null)
  const [dragState, setDragState] = useState<DragState | null>(null)
  const [groupDragState, setGroupDragState] = useState<GroupDragState | null>(null)
  const [groupResizeState, setGroupResizeState] = useState<GroupResizeState | null>(null)
  const [areaDrawState, setAreaDrawState] = useState<AreaDrawState | null>(null)
  const [edgeDragState, setEdgeDragState] = useState<EdgeDragState | null>(null)
  const [connectState, setConnectState] = useState<ConnectState | null>(null)
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null)
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null)
  const [connectMode, setConnectMode] = useState(false)
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null)
  const [prevConnectNonce, setPrevConnectNonce] = useState<number | null>(null)

  if (connectRequest && connectRequest.nonce !== prevConnectNonce) {
    setPrevConnectNonce(connectRequest.nonce)
    setConnectMode(true)
    setConnectSourceId(connectRequest.nodeId)
  }
  const [snapToGrid, setSnapToGrid] = useState(true)
  const [isDragOver, setIsDragOver] = useState(false)
  const hasCenteredInitialRef = useRef(false)

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes])

  const { routes, junctions } = useMemo(
    () =>
      computeIsometricRoutes(
        edges,
        nodeById,
        nodeToScreenCenter,
        TILE_HALF_W,
        TILE_HALF_H,
      ),
    [edges, nodeById],
  )

  const edgeLabelPoints = useMemo(() => {
    const occupied: LabelRect[] = []
    for (const node of nodes) {
      const { cx, cy } = nodeToScreenCenter(node)
      // Reserve both the 3D isometric illustration silhouette and the pill nameplate below it
      occupied.push({
        left: cx - 58,
        top: cy - 52,
        right: cx + 58,
        bottom: cy + 48,
      })
      const pillHalfW = Math.min(96, Math.max(46, node.name.length * 3.4 + 22))
      occupied.push({
        left: cx - pillHalfW,
        top: cy + 50,
        right: cx + pillHalfW,
        bottom: cy + 84,
      })
    }

    const result = new Map<string, Point2D>()
    for (const edge of edges) {
      const route = routes.get(edge.id)
      if (!route) continue
      if (!edge.label) {
        result.set(edge.id, { x: route.mx, y: route.my })
        continue
      }

      const candidates: Point2D[] = [{ x: route.mx, y: route.my }]
      if (route.points && route.points.length >= 2) {
        for (const t of [0.5, 0.38, 0.62, 0.28, 0.72, 0.2, 0.8]) {
          candidates.push(samplePolylineAt(route.points, t))
        }
      }
      for (const [dx, dy] of [
        [0, -26],
        [0, 26],
        [-44, -20],
        [44, 20],
        [44, -20],
        [-44, 20],
        [0, -48],
        [0, 48],
        [68, 0],
        [-68, 0],
      ]) {
        candidates.push({ x: route.mx + dx, y: route.my + dy })
      }

      const pillWidth = edge.label.length * 6.6 + 24
      const { point, rect } = resolveFreeCenterPoint(candidates, pillWidth, 22, occupied, 6)
      occupied.push(rect)
      result.set(edge.id, point)
    }

    return result
  }, [edges, nodes, routes])

  const currentStep =
    isSimActive && simulation.steps.length > 0
      ? simulation.steps[Math.min(activeStepIndex, simulation.steps.length - 1)]
      : null

  const activeEdgeSet = useMemo(
    () => new Set(currentStep?.edgeIds ?? []),
    [currentStep],
  )
  const activeNodeSet = useMemo(
    () => new Set(currentStep?.nodeIds ?? []),
    [currentStep],
  )

  const centerOnWorldPoint = useCallback(
    (worldX: number, worldY: number, targetZoom = zoom) => {
      const vp = viewportRef.current
      if (!vp) return
      const rect = vp.getBoundingClientRect()
      setPan({
        x: Math.round(rect.width / 2 - worldX * targetZoom),
        y: Math.round(rect.height / 2 - worldY * targetZoom),
      })
    },
    [zoom],
  )

  const centerBoardOrNode = useCallback(
    (specificNodeId?: string | null) => {
      const vp = viewportRef.current
      if (!vp) return
      if (specificNodeId) {
        const node = nodeById.get(specificNodeId)
        if (node) {
          const { cx, cy } = nodeToScreenCenter(node)
          centerOnWorldPoint(cx, cy)
          return
        }
      }
      if (nodes.length === 0) {
        const rect = vp.getBoundingClientRect()
        setPan({ x: Math.round(rect.width / 2 - 420), y: Math.round(rect.height / 2 - 260) })
        return
      }
      let minX = Number.POSITIVE_INFINITY
      let maxX = Number.NEGATIVE_INFINITY
      let minY = Number.POSITIVE_INFINITY
      let maxY = Number.NEGATIVE_INFINITY
      for (const n of nodes) {
        const { cx, cy } = nodeToScreenCenter(n)
        if (cx < minX) minX = cx
        if (cx > maxX) maxX = cx
        if (cy < minY) minY = cy
        if (cy > maxY) maxY = cy
      }
      centerOnWorldPoint((minX + maxX) / 2, (minY + maxY) / 2)
    },
    [centerOnWorldPoint, nodeById, nodes],
  )

  // Center diagram on initial mount
  useEffect(() => {
    if (hasCenteredInitialRef.current) return
    hasCenteredInitialRef.current = true
    centerBoardOrNode(null)
  }, [centerBoardOrNode])

  // Respond to external center requests (e.g. from Inspector)
  useEffect(() => {
    if (!centerRequest) return
    centerBoardOrNode(centerRequest.nodeId)
  }, [centerRequest, centerBoardOrNode])

  // Expose current viewport center in logical node coordinates for palette taps
  useEffect(() => {
    viewportCenterRef.current = () => {
      const vp = viewportRef.current
      if (!vp) return { x: 420, y: 260 }
      const rect = vp.getBoundingClientRect()
      const cx = (rect.width / 2 - pan.x) / zoom
      const cy = (rect.height / 2 - pan.y) / zoom
      return screenCenterToNodeCoords(cx, cy)
    }
  }, [pan, zoom, viewportCenterRef])

  const toStageCoords = (clientX: number, clientY: number) => {
    const vp = viewportRef.current
    if (!vp) return { x: 200, y: 200 }
    const rect = vp.getBoundingClientRect()
    return {
      x: Math.round((clientX - rect.left - pan.x) / zoom),
      y: Math.round((clientY - rect.top - pan.y) / zoom),
    }
  }

  const findTargetNodeAt = (clientX: number, clientY: number, excludeId: string): string | null => {
    const el = document.elementFromPoint(clientX, clientY)
    const nodeEl = el?.closest('[data-iso-node-id]') as HTMLElement | null
    const domId = nodeEl?.dataset.isoNodeId
    if (domId && domId !== excludeId) return domId

    const pt = toStageCoords(clientX, clientY)
    for (const node of nodes) {
      if (node.id === excludeId) continue
      const { cx, cy } = nodeToScreenCenter(node)
      if (Math.abs(pt.x - cx) <= 72 && Math.abs(pt.y - cy) <= 44) {
        return node.id
      }
    }
    return null
  }

  const handleNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: DesignNode) => {
    // Allow middle-click to pan the board and right-click to open context menu
    if (e.button !== 0) return
    if ((e.target as HTMLElement).closest('[data-connect-handle]')) return
    e.stopPropagation()

    if (connectMode) {
      if (!connectSourceId) {
        setConnectSourceId(node.id)
        onSelect({ kind: 'node', id: node.id })
      } else if (connectSourceId !== node.id) {
        onCreateEdge(connectSourceId, node.id)
        setConnectSourceId(null)
      } else {
        setConnectSourceId(null)
      }
      return
    }

    if (e.shiftKey) {
      onToggleMultiSelect(node.id)
      return
    }

    e.currentTarget.setPointerCapture(e.pointerId)
    onSelect({ kind: 'node', id: node.id })
    setDragState({
      nodeId: node.id,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      startNodeX: node.x,
      startNodeY: node.y,
    })
  }

  const handleNodePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return
    const dScreenX = (e.clientX - dragState.startPointerX) / zoom
    const dScreenY = (e.clientY - dragState.startPointerY) / zoom
    const rawX = dragState.startNodeX + dScreenX / ISO_SCALE_X
    const rawY = dragState.startNodeY + dScreenY / ISO_SCALE_Y

    if (snapToGrid) {
      const center = {
        cx: ISO_ORIGIN_X + rawX * ISO_SCALE_X,
        cy: ISO_ORIGIN_Y + rawY * ISO_SCALE_Y,
      }
      const snapped = snapScreenCenterToIsoGrid(center.cx, center.cy)
      const coords = screenCenterToNodeCoords(snapped.cx, snapped.cy)
      onMoveNode(dragState.nodeId, coords.x, coords.y)
    } else {
      onMoveNode(dragState.nodeId, Math.round(rawX), Math.round(rawY))
    }
  }

  const handleNodePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    setDragState(null)
  }

  const handleConnectPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    node: DesignNode,
  ) => {
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const { cx, cy } = nodeToScreenCenter(node)
    setConnectState({
      fromId: node.id,
      startX: cx + TILE_HALF_W,
      startY: cy,
      currentX: cx + TILE_HALF_W,
      currentY: cy,
    })
  }

  const handleConnectPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!connectState) return
    const pt = toStageCoords(e.clientX, e.clientY)
    setConnectState((prev) => (prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null))
    setHoverTargetId(findTargetNodeAt(e.clientX, e.clientY, connectState.fromId))
  }

  const handleConnectPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!connectState) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    const targetId = findTargetNodeAt(e.clientX, e.clientY, connectState.fromId)
    if (targetId && targetId !== connectState.fromId) {
      onCreateEdge(connectState.fromId, targetId)
    }
    setConnectState(null)
    setHoverTargetId(null)
  }

  const handleEdgePointerDown = (
    e: React.PointerEvent<Element>,
    edgeId: string,
  ) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setEdgeDragState({
      edgeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: 0,
    })
  }

  const handleEdgePointerMove = (e: React.PointerEvent<Element>) => {
    if (!edgeDragState) return
    const dist = Math.hypot(
      e.clientX - edgeDragState.startClientX,
      e.clientY - edgeDragState.startClientY,
    )
    const maxMoved = Math.max(edgeDragState.moved, dist)
    setEdgeDragState((prev) => (prev ? { ...prev, moved: maxMoved } : null))
    if (maxMoved < 4) return

    const pt = toStageCoords(e.clientX, e.clientY)
    const target = snapToGrid ? snapScreenCenterToIsoGrid(pt.x, pt.y) : { cx: pt.x, cy: pt.y }
    const coords = screenCenterToNodeCoords(target.cx, target.cy)
    onUpdateEdge(edgeDragState.edgeId, { waypoint: coords })
  }

  const handleEdgePointerUp = (
    e: React.PointerEvent<Element>,
    edgeId: string,
  ) => {
    if (!edgeDragState) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (edgeDragState.moved < 4) {
      onSelect({ kind: 'edge', id: edgeId })
    }
    setEdgeDragState(null)
  }

  const clampZoom = (next: number) => Math.min(1.8, Math.max(0.4, Number(next.toFixed(2))))

  const zoomAroundCenter = (nextZoomRaw: number) => {
    const nextZoom = clampZoom(nextZoomRaw)
    const vp = viewportRef.current
    if (!vp) {
      setZoom(nextZoom)
      return
    }
    const rect = vp.getBoundingClientRect()
    const cx = rect.width / 2
    const cy = rect.height / 2
    const worldX = (cx - pan.x) / zoom
    const worldY = (cy - pan.y) / zoom
    setZoom(nextZoom)
    setPan({
      x: Math.round(cx - worldX * nextZoom),
      y: Math.round(cy - worldY * nextZoom),
    })
  }

  const paperBg = isDark ? '#14151A' : '#FAF7F0'
  const gridStroke = isDark ? '#252834' : '#E8E1D3'

  return (
    <main
      style={{ backgroundColor: paperBg }}
      className="relative flex min-h-[440px] flex-1 flex-col overflow-hidden"
    >
      {/* Top-Left 4 Metric KPI Cards + Top-Right Replay / Pause / Toolbar */}
      <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex flex-wrap items-start justify-between gap-2.5">
        {/* 4 Metric Cards matching Designed-to-Scale HUD */}
        <div className="pointer-events-auto flex flex-wrap items-stretch gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-1.5 shadow-xs backdrop-blur-md">
            <div className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Activity className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                Latency (p50 / p95)
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {simulation.estimatedLatencyMs} ms{' '}
                <span className="text-[10px] font-normal text-muted-foreground">
                  / {simulation.p95LatencyMs}ms
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-1.5 shadow-xs backdrop-blur-md">
            <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Zap className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                Cache Hit
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {simulation.cacheHitRatePct}%
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-1.5 shadow-xs backdrop-blur-md sm:flex">
            <div className="flex size-7 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <Database className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                Modules
              </div>
              <div className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {nodes.length}
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-1.5 shadow-xs backdrop-blur-md md:flex">
            <div
              className={cn(
                'flex size-7 items-center justify-center rounded-lg',
                simulation.bottleneckCount > 0
                  ? 'bg-destructive/15 text-destructive'
                  : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
              )}
            >
              <AlertTriangle className="size-3.5" />
            </div>
            <div>
              <div className="font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                Score · {simulation.optimizationScore}/100
              </div>
              <div
                className={cn(
                  'font-mono text-xs font-semibold',
                  simulation.bottleneckCount > 0
                    ? 'text-destructive'
                    : 'text-emerald-600 dark:text-emerald-400',
                )}
              >
                {simulation.bottleneckCount > 0
                  ? `${simulation.bottleneckCount} bottleneck`
                  : 'Optimized'}
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right Grouped Capsules: Traffic Load + Playback + Canvas Tools */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <TrafficLoadControl trafficRps={trafficRps} onTrafficChange={onTrafficChange} />

          {/* Playback capsule */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/85 p-1 shadow-xs backdrop-blur-md">
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onReplaySim}
              disabled={simulation.steps.length === 0}
              className="h-7 gap-1 rounded-lg px-2 font-mono text-[11px]"
              title="Replay flow from step 1"
            >
              <RotateCcw className="size-3" />
              Replay
            </Button>

            <Button
              type="button"
              size="xs"
              variant={isPlaying ? 'secondary' : 'default'}
              onClick={onTogglePlay}
              disabled={simulation.steps.length === 0}
              className="h-7 gap-1 rounded-lg px-2.5 font-mono text-[11px]"
            >
              {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
              {isPlaying ? 'Pause' : 'Play'}
            </Button>

            <div className="mx-0.5 h-4 w-px bg-border" />

            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={onStepPrev}
              disabled={simulation.steps.length === 0}
              title="Previous step"
              aria-label="Previous step"
              className="size-7 rounded-lg"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={onStepNext}
              disabled={simulation.steps.length === 0}
              title="Next step"
              aria-label="Next step"
              className="size-7 rounded-lg"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>

          {/* Canvas Tools capsule */}
          <div className="inline-flex items-center gap-1 rounded-xl border border-border/80 bg-card/85 p-1 shadow-xs backdrop-blur-md">
            <Button
              type="button"
              size="xs"
              variant={connectMode ? 'default' : 'ghost'}
              onClick={() => {
                setConnectMode((m) => !m)
                setConnectSourceId(null)
              }}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Click source module then target module to connect"
            >
              <Link2 className="size-3.5" />
              {connectMode ? (connectSourceId ? 'Click target...' : 'Pick source') : 'Connect'}
            </Button>

            <Button
              type="button"
              size="xs"
              variant={snapToGrid ? 'secondary' : 'ghost'}
              onClick={() => setSnapToGrid((s) => !s)}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Snap components to isometric diamond grid"
            >
              <Magnet className="size-3.5" />
              Snap
            </Button>

            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() =>
                centerBoardOrNode(selection?.kind === 'node' ? selection.id : null)
              }
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title={
                selection?.kind === 'node'
                  ? 'Center selected component'
                  : 'Center diagram on board'
              }
            >
              <LocateFixed className="size-3.5" />
              <span className="hidden sm:inline">Center</span>
            </Button>

            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onCreateGroupFromSelection}
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Create a visual group container (or Shift+click multiple components first)"
            >
              <Layers className="size-3.5" />
              <span className="hidden sm:inline">
                {multiSelectedIds.length > 0 ? `Group (${multiSelectedIds.length})` : 'Group'}
              </span>
            </Button>

            <Button
              type="button"
              size="xs"
              variant={isAreaDrawMode ? 'default' : 'ghost'}
              onClick={() => onToggleAreaDrawMode()}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Draw a group zone area anywhere on the board (G or Shift+Drag)"
            >
              <SquareDashed className="size-3.5" />
              <span className="hidden sm:inline">Area</span>
            </Button>

            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={onAutoLayout}
              disabled={nodes.length === 0}
              className="h-7 gap-1 rounded-lg px-2 text-[11px]"
              title="Tidy up component positions"
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">Tidy</span>
            </Button>

            <Separator orientation="vertical" className="mx-0.5 hidden h-4 sm:block" />

            <div className="hidden items-center gap-0.5 sm:inline-flex">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => zoomAroundCenter(zoom - 0.1)}
                aria-label="Zoom out"
                className="size-7 rounded-lg"
              >
                <Minus className="size-3" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => zoomAroundCenter(1)}
                className="h-7 min-w-10 px-1.5 font-mono text-[11px] font-medium tabular-nums"
              >
                {Math.round(zoom * 100)}%
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => zoomAroundCenter(zoom + 0.1)}
                aria-label="Zoom in"
                className="size-7 rounded-lg"
              >
                <Plus className="size-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Infinite Mouse-Pannable & Full-Board Isometric Diamond Grid Stage */}
      <div
        ref={viewportRef}
        className={cn(
          'relative flex-1 overflow-hidden select-none touch-none transition-shadow',
          isAreaDrawMode || areaDrawState
            ? 'cursor-crosshair'
            : panState
              ? 'cursor-grabbing'
              : 'cursor-grab',
          isDragOver && 'ring-2 ring-inset ring-primary',
        )}
        onContextMenu={(e) => {
          e.preventDefault()
          const pt = toStageCoords(e.clientX, e.clientY)
          const center = snapToGrid ? snapScreenCenterToIsoGrid(pt.x, pt.y) : { cx: pt.x, cy: pt.y }
          const coords = screenCenterToNodeCoords(center.cx, center.cy)
          onOpenContextMenu({
            clientX: e.clientX,
            clientY: e.clientY,
            target: { kind: 'canvas', x: coords.x, y: coords.y },
          })
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.button !== 1) return
          const targetEl = e.target as HTMLElement | null
          if (targetEl?.closest('button, a, input, textarea, select, [data-canvas-ui="true"]')) {
            return
          }
          e.currentTarget.setPointerCapture(e.pointerId)
          if (e.button === 0 && (isAreaDrawMode || e.shiftKey)) {
            const pt = toStageCoords(e.clientX, e.clientY)
            setAreaDrawState({
              startX: pt.x,
              startY: pt.y,
              currentX: pt.x,
              currentY: pt.y,
            })
            return
          }
          setPanState({
            startPointerX: e.clientX,
            startPointerY: e.clientY,
            startPanX: pan.x,
            startPanY: pan.y,
            moved: 0,
          })
        }}
        onPointerMove={(e) => {
          if (areaDrawState) {
            const pt = toStageCoords(e.clientX, e.clientY)
            setAreaDrawState((prev) =>
              prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null,
            )
            return
          }
          if (!panState) return
          const dx = e.clientX - panState.startPointerX
          const dy = e.clientY - panState.startPointerY
          setPan({ x: panState.startPanX + dx, y: panState.startPanY + dy })
          setPanState((prev) =>
            prev ? { ...prev, moved: Math.max(prev.moved, Math.hypot(dx, dy)) } : null,
          )
        }}
        onPointerUp={(e) => {
          if (areaDrawState) {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
            const left = Math.min(areaDrawState.startX, areaDrawState.currentX)
            const top = Math.min(areaDrawState.startY, areaDrawState.currentY)
            const width = Math.abs(areaDrawState.currentX - areaDrawState.startX)
            const height = Math.abs(areaDrawState.currentY - areaDrawState.startY)
            setAreaDrawState(null)
            if (width >= 24 && height >= 24) {
              onCreateGroupFromArea(screenRectToCanonicalBounds(left, top, width, height))
              if (isAreaDrawMode) onToggleAreaDrawMode(false)
            } else if (isAreaDrawMode) {
              onCreateGroupFromArea(
                screenRectToCanonicalBounds(left - 140, top - 90, 280, 180),
              )
              onToggleAreaDrawMode(false)
            }
            return
          }
          if (!panState) return
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId)
          }
          if (panState.moved < 5) {
            setConnectSourceId(null)
            onSelect(null)
          }
          setPanState(null)
        }}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            const vp = viewportRef.current
            if (!vp) return
            const rect = vp.getBoundingClientRect()
            const nextZoom = clampZoom(zoom + (e.deltaY < 0 ? 0.08 : -0.08))
            const px = e.clientX - rect.left
            const py = e.clientY - rect.top
            const worldX = (px - pan.x) / zoom
            const worldY = (py - pan.y) / zoom
            setZoom(nextZoom)
            setPan({
              x: Math.round(px - worldX * nextZoom),
              y: Math.round(py - worldY * nextZoom),
            })
          } else {
            setPan((prev) => ({
              x: Math.round(prev.x - e.deltaX),
              y: Math.round(prev.y - e.deltaY),
            }))
          }
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('application/x-design-module')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
            setIsDragOver(true)
          }
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          setIsDragOver(false)
          const rawType = e.dataTransfer.getData('application/x-design-module') as ModuleType
          if (!rawType) return
          e.preventDefault()
          const pt = toStageCoords(e.clientX, e.clientY)
          const center = snapToGrid ? snapScreenCenterToIsoGrid(pt.x, pt.y) : { cx: pt.x, cy: pt.y }
          const coords = screenCenterToNodeCoords(center.cx, center.cy)
          onDropNewNode(rawType, coords.x, coords.y)
        }}
      >
        {/* Full-bleed infinite isometric diamond grid covering 100% of board */}
        <svg className="pointer-events-none absolute inset-0 size-full">
          <defs>
            <pattern
              id="iso-diamond-grid"
              width="48"
              height="24"
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}
            >
              <path
                d="M 24 0 L 48 12 L 24 24 L 0 12 Z"
                fill="none"
                stroke={gridStroke}
                strokeWidth={1}
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#iso-diamond-grid)" />
        </svg>

        {/* Multi-select Group Action Bar */}
        {multiSelectedIds.length > 0 && (
          <div
            data-canvas-ui="true"
            onPointerDown={(e) => e.stopPropagation()}
            className="pointer-events-auto absolute top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-indigo-500/40 bg-card/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md"
          >
            <span className="font-medium text-foreground">
              {multiSelectedIds.length} component{multiSelectedIds.length > 1 ? 's' : ''} selected
            </span>
            <Button
              type="button"
              size="xs"
              className="h-6 gap-1 px-2.5 text-[11px]"
              onClick={onCreateGroupFromSelection}
            >
              <Layers className="size-3" />
              Group selection
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              className="h-6 px-2 text-[11px]"
              onClick={onClearMultiSelect}
            >
              Clear
            </Button>
          </div>
        )}

        {/* Transformed Infinite World Layer */}
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="pointer-events-none absolute top-0 left-0"
        >
          {/* Isometric Group Collection Enclosures */}
          {groups.map((group) => {
            const box = computeGroupBox(
              group,
              nodeById,
              (n) => {
                const { cx, cy } = nodeToScreenCenter(n)
                return { minX: cx, minY: cy, maxX: cx, maxY: cy }
              },
              { left: 112, top: 82, right: 112, bottom: 76 },
              (b) => {
                const minX = ISO_ORIGIN_X + (b.x - NODE_WIDTH / 2) * ISO_SCALE_X
                const minY = ISO_ORIGIN_Y + (b.y - NODE_HEIGHT / 2) * ISO_SCALE_Y
                return {
                  minX,
                  minY,
                  maxX: minX + b.width * ISO_SCALE_X,
                  maxY: minY + b.height * ISO_SCALE_Y,
                }
              },
            )
            if (!box) return null
            const theme = GROUP_COLOR_META[group.color]
            const isSelected = selection?.kind === 'group' && selection.id === group.id
            return (
              <div
                key={group.id}
                style={{
                  left: box.left,
                  top: box.top,
                  width: box.width,
                  height: box.height,
                  borderColor: theme.strokeHex,
                  backgroundColor: isDark ? theme.darkFillRgba : theme.fillRgba,
                }}
                className={cn(
                  'group/zone pointer-events-none absolute rounded-2xl border-2 border-dashed transition-shadow',
                  isSelected && 'ring-2 ring-indigo-500/35 shadow-sm',
                )}
              >
                <div
                  onPointerDown={(e) => {
                    if (e.button !== 0) return
                    e.stopPropagation()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    onSelect({ kind: 'group', id: group.id })
                    setGroupDragState({
                      groupId: group.id,
                      lastClientX: e.clientX,
                      lastClientY: e.clientY,
                    })
                  }}
                  onPointerMove={(e) => {
                    if (!groupDragState || groupDragState.groupId !== group.id) return
                    const dScreenX = (e.clientX - groupDragState.lastClientX) / zoom
                    const dScreenY = (e.clientY - groupDragState.lastClientY) / zoom
                    const dx = Math.round(dScreenX / ISO_SCALE_X)
                    const dy = Math.round(dScreenY / ISO_SCALE_Y)
                    if (dx !== 0 || dy !== 0) {
                      onMoveGroup(group.id, dx, dy)
                      setGroupDragState({
                        groupId: group.id,
                        lastClientX: e.clientX,
                        lastClientY: e.clientY,
                      })
                    }
                  }}
                  onPointerUp={(e) => {
                    if (!groupDragState) return
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId)
                    }
                    setGroupDragState(null)
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onSelect({ kind: 'group', id: group.id })
                    onOpenContextMenu({
                      clientX: e.clientX,
                      clientY: e.clientY,
                      target: { kind: 'group', id: group.id },
                    })
                  }}
                  className={cn(
                    'pointer-events-auto absolute -top-3.5 left-4 inline-flex cursor-grab items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold shadow-xs backdrop-blur-sm active:cursor-grabbing',
                    theme.pillClass,
                  )}
                  title="Drag header to move entire group · Click to edit group"
                >
                  <Layers className="size-3" />
                  <span>{group.name}</span>
                  <span className="opacity-70">({box.memberCount})</span>
                </div>

                {/* Area Resize Handle */}
                <div
                  onPointerDown={(e) => {
                    if (e.button !== 0) return
                    e.stopPropagation()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    onSelect({ kind: 'group', id: group.id })
                    setGroupResizeState({
                      groupId: group.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      left: box.left,
                      top: box.top,
                      startWidth: box.width,
                      startHeight: box.height,
                    })
                  }}
                  onPointerMove={(e) => {
                    if (!groupResizeState || groupResizeState.groupId !== group.id) return
                    const dx = (e.clientX - groupResizeState.startClientX) / zoom
                    const dy = (e.clientY - groupResizeState.startClientY) / zoom
                    onUpdateGroup(
                      group.id,
                      {
                        bounds: screenRectToCanonicalBounds(
                          groupResizeState.left,
                          groupResizeState.top,
                          Math.max(160, groupResizeState.startWidth + dx),
                          Math.max(100, groupResizeState.startHeight + dy),
                        ),
                      },
                    )
                  }}
                  onPointerUp={(e) => {
                    if (!groupResizeState) return
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId)
                    }
                    setGroupResizeState(null)
                  }}
                  onClick={(e) => e.stopPropagation()}
                  title="Drag to resize group area"
                  style={{ borderColor: theme.strokeHex }}
                  className={cn(
                    'pointer-events-auto absolute -right-1.5 -bottom-1.5 size-3.5 cursor-nwse-resize rounded-sm border-2 bg-background shadow-xs transition-opacity',
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover/zone:opacity-100',
                  )}
                />
              </div>
            )
          })}

          {areaDrawState && (() => {
            const ax = Math.min(areaDrawState.startX, areaDrawState.currentX)
            const ay = Math.min(areaDrawState.startY, areaDrawState.currentY)
            const aw = Math.abs(areaDrawState.currentX - areaDrawState.startX)
            const ah = Math.abs(areaDrawState.currentY - areaDrawState.startY)
            const countInside = nodes.filter((n) => {
              const { cx, cy } = nodeToScreenCenter(n)
              return cx >= ax && cx <= ax + aw && cy >= ay && cy <= ay + ah
            }).length
            return (
              <div
                style={{ left: ax, top: ay, width: aw, height: ah }}
                className="pointer-events-none absolute z-30 rounded-2xl border-2 border-dashed border-primary bg-primary/10"
              >
                <span className="absolute -top-3 left-4 rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground shadow-xs">
                  New Area ({countInside} {countInside === 1 ? 'module' : 'modules'})
                </span>
              </div>
            )
          })()}
          {/* Overflow-visible SVG Connections + Animated Packets */}
          <svg
            width={1}
            height={1}
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
          >
            <defs>
              <marker
                id="iso-arrow-default"
                viewBox="0 0 10 10"
                refX="8.2"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 9 5 L 1 8.5 Q 2.8 5 1 1.5 Z"
                  fill={isDark ? '#94A3B8' : '#1E293B'}
                />
              </marker>
              <marker
                id="iso-arrow-hover"
                viewBox="0 0 10 10"
                refX="8.2"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Q 2.8 5 1 1.5 Z" fill="#6366F1" />
              </marker>
              <marker
                id="iso-arrow-selected"
                viewBox="0 0 10 10"
                refX="8.2"
                refY="5"
                markerWidth="7.2"
                markerHeight="7.2"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Q 2.8 5 1 1.5 Z" fill="#4F46E5" />
              </marker>
              <marker
                id="iso-arrow-active"
                viewBox="0 0 10 10"
                refX="8.2"
                refY="5"
                markerWidth="7.2"
                markerHeight="7.2"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Q 2.8 5 1 1.5 Z" fill="#059669" />
              </marker>
              <marker
                id="iso-arrow-preview"
                viewBox="0 0 10 10"
                refX="8.2"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Q 2.8 5 1 1.5 Z" fill="#4F46E5" />
              </marker>
            </defs>

              {/* Connections */}
              {edges.map((edge) => {
                const route = routes.get(edge.id)
                if (!route) return null

                const isSelected = selection?.kind === 'edge' && selection.id === edge.id
                const isHovered = hoveredEdgeId === edge.id
                const isFlowActive = activeEdgeSet.has(edge.id)
                const packetKind = simulation.edgePacketKinds[edge.id] ?? 'request'
                const travelSec = simulation.edgeTravelDurationSec[edge.id] ?? 1.25
                const labelPos = edgeLabelPoints.get(edge.id) ?? { x: route.mx, y: route.my }

                const strokeColor = isSelected
                  ? '#4F46E5'
                  : isHovered
                    ? '#6366F1'
                    : isFlowActive
                      ? '#059669'
                      : isDark
                        ? '#94A3B8'
                        : '#1E293B'

                return (
                  <g
                    key={edge.id}
                    className="pointer-events-auto"
                    onMouseEnter={() => setHoveredEdgeId(edge.id)}
                    onMouseLeave={() => setHoveredEdgeId((prev) => (prev === edge.id ? null : prev))}
                  >
                    {/* Invisible wide hit path — click to select or drag to rearrange connector path */}
                    <path
                      d={route.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={18}
                      className="cursor-grab touch-none active:cursor-grabbing"
                      onPointerDown={(e) => handleEdgePointerDown(e, edge.id)}
                      onPointerMove={handleEdgePointerMove}
                      onPointerUp={(e) => handleEdgePointerUp(e, edge.id)}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onSelect({ kind: 'edge', id: edge.id })
                        onOpenContextMenu({
                          clientX: e.clientX,
                          clientY: e.clientY,
                          target: { kind: 'edge', id: edge.id },
                        })
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation()
                        onUpdateEdge(edge.id, { waypoint: undefined, routeBend: undefined })
                      }}
                    >
                      <title>Drag connector to rearrange path · Double-click to reset</title>
                    </path>

                    {/* Soft glow halo when hovered, selected, or active */}
                    {(isSelected || isHovered || isFlowActive) && (
                      <path
                        d={route.d}
                        fill="none"
                        stroke={strokeColor}
                        strokeOpacity={isSelected ? 0.22 : 0.16}
                        strokeWidth={9}
                        strokeLinecap="round"
                        className="pointer-events-none"
                      />
                    )}

                    {/* Visible straight isometric connector */}
                    <path
                      d={route.d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isSelected || isHovered || isFlowActive ? 2.4 : 1.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      markerEnd={
                        isSelected
                          ? 'url(#iso-arrow-selected)'
                          : isHovered
                            ? 'url(#iso-arrow-hover)'
                            : isFlowActive
                              ? 'url(#iso-arrow-active)'
                              : 'url(#iso-arrow-default)'
                      }
                      className="pointer-events-none transition-colors"
                    />

                    {/* Subtle origin anchor dot */}
                    <circle
                      cx={route.sx}
                      cy={route.sy}
                      r={isSelected || isHovered ? 3.2 : 2.3}
                      fill={strokeColor}
                      className="pointer-events-none"
                    />

                    {/* Animated typed packet riding along the straight isometric route */}
                    {isFlowActive && (
                      <g className="pointer-events-none">
                        {renderPacketGlyph(packetKind)}
                        <animateMotion
                          dur={`${Number((isPlaying ? travelSec : travelSec * 1.45).toFixed(2))}s`}
                          repeatCount="indefinite"
                          path={route.d}
                        />
                      </g>
                    )}

                    {/* Protocol label pill (draggable to arrange path) */}
                    {edge.label && (
                      <g
                        transform={`translate(${labelPos.x}, ${labelPos.y})`}
                        className="cursor-grab touch-none active:cursor-grabbing"
                        onPointerDown={(e) => handleEdgePointerDown(e, edge.id)}
                        onPointerMove={handleEdgePointerMove}
                        onPointerUp={(e) => handleEdgePointerUp(e, edge.id)}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          onSelect({ kind: 'edge', id: edge.id })
                          onOpenContextMenu({
                            clientX: e.clientX,
                            clientY: e.clientY,
                            target: { kind: 'edge', id: edge.id },
                          })
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          onUpdateEdge(edge.id, { waypoint: undefined, routeBend: undefined })
                        }}
                      >
                        <title>Drag to rearrange path · Double-click to reset</title>
                        <rect
                          x={-(edge.label.length * 3.3 + 11)}
                          y={-10}
                          width={edge.label.length * 6.6 + 22}
                          height={21}
                          rx={10.5}
                          ry={10.5}
                          fill="rgba(15,23,42,0.10)"
                          transform="translate(0, 1.5)"
                        />
                        <rect
                          x={-(edge.label.length * 3.3 + 11)}
                          y={-11}
                          width={edge.label.length * 6.6 + 22}
                          height={21}
                          rx={10.5}
                          ry={10.5}
                          fill={
                            isSelected
                              ? '#4F46E5'
                              : isDark
                                ? '#1E293B'
                                : '#FFFFFF'
                          }
                          stroke={
                            isSelected
                              ? '#4F46E5'
                              : isHovered
                                ? '#6366F1'
                                : isDark
                                  ? '#475569'
                                  : '#1E293B'
                          }
                          strokeWidth={1.3}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={isSelected || isDark ? '#FFFFFF' : '#0F172A'}
                          className="font-mono text-[10px] font-medium select-none"
                        >
                          {edge.label}
                        </text>
                      </g>
                    )}

                    {/* Midpoint arrange diamond grip (for unlabeled edges or hovered/selected/custom paths) */}
                    {(!edge.label || route.isCustom || isSelected || isHovered) && (
                      <g
                        transform={`translate(${
                          edge.label ? labelPos.x - (edge.label.length * 3.3 + 22) : labelPos.x
                        }, ${labelPos.y})`}
                        className="cursor-grab touch-none active:cursor-grabbing"
                        onPointerDown={(e) => handleEdgePointerDown(e, edge.id)}
                        onPointerMove={handleEdgePointerMove}
                        onPointerUp={(e) => handleEdgePointerUp(e, edge.id)}
                        onDoubleClick={(e) => {
                          e.stopPropagation()
                          onUpdateEdge(edge.id, { waypoint: undefined, routeBend: undefined })
                        }}
                      >
                        <title>Drag to rearrange connector path · Double-click to reset</title>
                        <rect
                          x={-6}
                          y={-6}
                          width={12}
                          height={12}
                          rx={2.5}
                          transform="rotate(45)"
                          fill={route.isCustom ? '#4F46E5' : '#FFFFFF'}
                          stroke="#4F46E5"
                          strokeWidth={1.6}
                        />
                        <circle
                          r={1.8}
                          fill={route.isCustom ? '#FFFFFF' : '#4F46E5'}
                        />
                      </g>
                    )}

                    {/* Interactive Split / Branch dot when edge is hovered or selected */}
                    {(isSelected || isHovered) && (
                      <g
                        transform={`translate(${labelPos.x + (edge.label ? edge.label.length * 3.3 + 22 : 0)}, ${labelPos.y})`}
                        className="cursor-crosshair"
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          e.preventDefault()
                          ;(e.currentTarget as unknown as Element).setPointerCapture(e.pointerId)
                          setConnectState({
                            fromId: edge.from,
                            startX: labelPos.x,
                            startY: labelPos.y,
                            currentX: labelPos.x,
                            currentY: labelPos.y,
                          })
                        }}
                        onPointerMove={(e) => {
                          if (!connectState) return
                          const pt = toStageCoords(e.clientX, e.clientY)
                          setConnectState((prev) =>
                            prev ? { ...prev, currentX: pt.x, currentY: pt.y } : null,
                          )
                          setHoverTargetId(
                            findTargetNodeAt(e.clientX, e.clientY, connectState.fromId),
                          )
                        }}
                        onPointerUp={(e) => {
                          if (!connectState) return
                          const targetId = findTargetNodeAt(
                            e.clientX,
                            e.clientY,
                            connectState.fromId,
                          )
                          if (targetId && targetId !== connectState.fromId) {
                            onCreateEdge(connectState.fromId, targetId)
                          }
                          setConnectState(null)
                          setHoverTargetId(null)
                        }}
                      >
                        <title>Drag to split &amp; branch this connector to another component</title>
                        <circle
                          r={8.5}
                          fill="#FFFFFF"
                          stroke="#4F46E5"
                          strokeWidth={1.6}
                        />
                        <path
                          d="M -3.5 0 H 3.5 M 0 -3.5 V 3.5"
                          stroke="#4F46E5"
                          strokeWidth={1.7}
                          strokeLinecap="round"
                        />
                      </g>
                    )}
                  </g>
                )
              })}

              {/* Split Bus Junction Dots */}
              {junctions.map((j) => (
                <g key={j.key} transform={`translate(${j.x}, ${j.y})`} className="pointer-events-none">
                  <circle
                    r={4.5}
                    fill={isDark ? '#F8FAFC' : '#1E293B'}
                    stroke={isDark ? '#1E293B' : '#FAF7F0'}
                    strokeWidth={1.8}
                  />
                </g>
              ))}

              {/* Straight isometric dashed connection preview while dragging handle or split */}
              {connectState && (
                <path
                  d={buildStraightIsoPreview(
                    connectState.startX,
                    connectState.startY,
                    connectState.currentX,
                    connectState.currentY,
                  )}
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth={2.2}
                  strokeDasharray="6 4"
                  markerEnd="url(#iso-arrow-preview)"
                />
              )}
            </svg>

            {/* Isometric 3D Components */}
            {nodes.map((node) => {
              const { cx, cy } = nodeToScreenCenter(node)
              const isSelected = selection?.kind === 'node' && selection.id === node.id
              const isMultiSelected = multiSelectedIds.includes(node.id)
              const isConnectSrc = connectSourceId === node.id
              const isConnectTarget = hoverTargetId === node.id
              const isFlowNode = activeNodeSet.has(node.id)
              const telemetry = simulation.nodeTelemetry[node.id]

              return (
                <div
                  key={node.id}
                  data-iso-node-id={node.id}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
                  onClick={(e) => e.stopPropagation()}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    onSelect({ kind: 'node', id: node.id })
                    onOpenContextMenu({
                      clientX: e.clientX,
                      clientY: e.clientY,
                      target: { kind: 'node', id: node.id },
                    })
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation()
                    centerBoardOrNode(node.id)
                  }}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onPointerMove={handleNodePointerMove}
                  onPointerUp={handleNodePointerUp}
                  style={{
                    left: cx - 94,
                    top: cy - 58,
                  }}
                  title={
                    telemetry && telemetry.health !== 'healthy'
                      ? `${node.name}: ${telemetry.reason}`
                      : `${node.desc || node.name} (Double-click to center)`
                  }
                  className={cn(
                    'group pointer-events-auto absolute cursor-grab touch-none transition-transform active:cursor-grabbing',
                    (isSelected || isMultiSelected || isConnectSrc || isConnectTarget) && 'scale-[1.03]',
                    isMultiSelected && 'rounded-2xl ring-2 ring-sky-500 ring-offset-2 ring-offset-transparent',
                  )}
                >
                  <IsometricNodeGraphic
                    type={node.type}
                    name={node.name}
                    subtitle={node.config ? summarizeNodeConfig(node) : undefined}
                    isSelected={isSelected || isConnectSrc || isConnectTarget}
                    isActive={isFlowNode}
                    health={telemetry?.health ?? 'healthy'}
                  />

                  {/* Right-corner connector port */}
                  <button
                    type="button"
                    data-connect-handle="true"
                    aria-label={`Connect from ${node.name}`}
                    title="Drag onto another component to connect"
                    onPointerDown={(e) => handleConnectPointerDown(e, node)}
                    onPointerMove={handleConnectPointerMove}
                    onPointerUp={handleConnectPointerUp}
                    className={cn(
                      'absolute top-[46px] right-[18px] flex size-6 cursor-crosshair items-center justify-center rounded-full border-2 border-indigo-600 bg-white text-indigo-600 shadow-sm transition-all touch-none hover:scale-110 hover:bg-indigo-600 hover:text-white',
                      'opacity-0 group-hover:opacity-100',
                      (isSelected || isConnectSrc) && 'opacity-100',
                    )}
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
              )
            })}

          </div>

        {/* Empty canvas state */}
        {nodes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
            <div
              data-canvas-ui="true"
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto max-w-sm rounded-xl border border-dashed border-border bg-card/85 p-5 text-center backdrop-blur-xs"
            >
              <p className="text-sm font-medium text-foreground">Isometric 3D Plane is empty</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Drag 3D components from the left dock onto the grid, or generate an architecture
                by choosing Low, Mid, or High Level in AI Prompt.
              </p>
              {onOpenArchitect && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenArchitect}
                  className="mt-3 font-mono text-xs"
                >
                  Open AI Prompt
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hover Info Card for board nodes */}
      {hoveredNodeId && !dragState && !connectState && !panState && nodeById.get(hoveredNodeId) && (
<<<<<<< HEAD:src/features/system-design/canvas/components/CanvasIsometric.tsx
        <div className="pointer-events-none absolute bottom-16 left-3 z-30 w-72">
=======
        <div className="pointer-events-none absolute bottom-3 left-3 z-30 w-72 sm:left-17">
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/CanvasIsometric.tsx
          <ModuleInfoCard
            type={nodeById.get(hoveredNodeId)!.type}
            node={nodeById.get(hoveredNodeId)!}
            healthNote={simulation.nodeTelemetry[hoveredNodeId]}
            hint="Click to inspect · Press H for full guide"
          />
        </div>
      )}

<<<<<<< HEAD:src/features/system-design/canvas/components/CanvasIsometric.tsx
      {/* Floating Bottom Grid Legend + Step Capsule (leaves full canvas edge-to-edge) */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-end justify-between gap-2">
        <PacketLegend />

        {/* Active step narration capsule */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-border/80 bg-card/85 px-3 py-2 shadow-xs backdrop-blur-md">
          <p className="max-w-[340px] truncate font-mono text-[11px] text-muted-foreground lg:max-w-[460px]">
            {currentStep ? (
              <>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {currentStep.index + 1}/{simulation.steps.length}:{' '}
                </span>
                <span className="text-foreground">{currentStep.description}</span>
              </>
            ) : (
              simulation.insight
            )}
          </p>
        </div>
      </div>
=======
>>>>>>> b98ec45 (Add OpenRouter AI support and live simulation metrics):src/components/CanvasIsometric.tsx
    </main>
  )
}
