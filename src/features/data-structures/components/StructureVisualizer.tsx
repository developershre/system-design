import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import type {
  ArraySnapshot,
  BinaryTreeNodeSnap,
  BinaryTreeSnapshot,
  GraphSnapshot,
  HashMapSnapshot,
  HighlightRole,
  LinkedListSnapshot,
  QueueSnapshot,
  StackSnapshot,
  StructureSnapshot,
} from '@/features/data-structures/types'
import { cn } from 'cn'

function highlightBoxClasses(role?: HighlightRole): string {
  switch (role) {
    case 'inserted':
      return 'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/30'
    case 'compare':
      return 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/30'
    case 'found':
      return 'border-sky-500 bg-sky-500/15 text-sky-900 dark:text-sky-200 ring-2 ring-sky-500/30'
    case 'removed':
      return 'border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200 ring-2 ring-rose-500/30'
    case 'active':
      return 'border-indigo-500 bg-indigo-500/15 text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-500/30'
    default:
      return 'border-border bg-card text-foreground'
  }
}

function highlightStrokeFill(role?: HighlightRole): {
  stroke: string
  fillClass: string
} {
  switch (role) {
    case 'inserted':
      return { stroke: '#10B981', fillClass: 'fill-emerald-500/20' }
    case 'compare':
      return { stroke: '#F59E0B', fillClass: 'fill-amber-500/20' }
    case 'found':
      return { stroke: '#0EA5E9', fillClass: 'fill-sky-500/20' }
    case 'removed':
      return { stroke: '#EF4444', fillClass: 'fill-rose-500/20' }
    case 'active':
      return { stroke: '#6366F1', fillClass: 'fill-indigo-500/20' }
    default:
      return { stroke: 'currentColor', fillClass: 'fill-card' }
  }
}

function ArrayView({ snap }: { snap: ArraySnapshot }) {
  const numericValues = snap.items.map((v) => (typeof v === 'number' ? v : 0))
  const allNumeric = snap.items.length > 0 && snap.items.every((v) => typeof v === 'number')
  const maxVal = allNumeric ? Math.max(1, ...numericValues) : 1

  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Array
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          length = {snap.items.length}
        </span>
      </div>

      {snap.items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-6 text-center font-mono text-xs text-muted-foreground">
          [] (empty array)
        </div>
      ) : (
        <div className="space-y-4">
          {/* Proportional Bar View for numeric arrays */}
          {allNumeric && (
            <div className="flex h-32 items-end justify-center gap-2 rounded-xl border border-border/70 bg-gradient-to-b from-muted/60 to-muted/20 px-4 pt-4 pb-2 shadow-inner">
              {snap.items.map((val, idx) => {
                const pct = Math.max(14, Math.round((Number(val) / maxVal) * 100))
                const role = snap.highlights[idx]
                return (
                  <div key={idx} className="flex h-full min-w-9 max-w-14 flex-1 flex-col items-center justify-end gap-1">
                    <span className="font-mono text-[10px] text-muted-foreground">{String(val)}</span>
                    <div
                      style={{ height: `${pct}%` }}
                      className={cn(
                        'w-full rounded-t-md border transition-all duration-300',
                        highlightBoxClasses(role),
                        !role && 'border-indigo-500/40 bg-indigo-500/15',
                      )}
                    />
                  </div>
                )
              })}
            </div>
          )}

          {/* Indexed Cell Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {snap.items.map((item, idx) => {
              const role = snap.highlights[idx]
              const pointerLabels = Object.entries(snap.pointers ?? {})
                .filter(([, targetIdx]) => targetIdx === idx)
                .map(([label]) => label)

              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      'flex min-w-12 flex-col items-center justify-center rounded-lg border px-2.5 py-2 font-mono transition-all duration-200',
                      highlightBoxClasses(role),
                    )}
                  >
                    <span className="text-sm font-semibold">{String(item ?? 'null')}</span>
                    <span className="mt-0.5 text-[10px] opacity-65">[{idx}]</span>
                  </div>
                  {pointerLabels.length > 0 && (
                    <Badge variant="default" className="h-4 px-1.5 font-mono text-[9px]">
                      {pointerLabels.join(',')}
                    </Badge>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Card>
  )
}

function LinkedListView({ snap }: { snap: LinkedListSnapshot }) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Linked List
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {snap.nodes.length} nodes
        </span>
      </div>

      {snap.nodes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-6 text-center font-mono text-xs text-muted-foreground">
          HEAD -&gt; NULL
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-y-3 overflow-x-auto pb-1">
          <Badge variant="outline" className="mr-2 font-mono text-[10px]">
            HEAD
          </Badge>
          {snap.nodes.map((node, idx) => (
            <div key={node.id} className="flex items-center">
              <div
                className={cn(
                  'flex overflow-hidden rounded-lg border font-mono text-xs shadow-2xs transition-all',
                  highlightBoxClasses(node.highlight),
                )}
              >
                <span className="px-3 py-2 font-semibold">{String(node.value ?? 'null')}</span>
                <span className="border-l border-border/70 bg-muted/40 px-2 py-2 text-[10px] text-muted-foreground">
                  {idx < snap.nodes.length - 1 ? 'next' : 'null'}
                </span>
              </div>
              <svg width="28" height="16" viewBox="0 0 28 16" className="shrink-0 text-muted-foreground">
                <line x1="2" y1="8" x2="21" y2="8" stroke="currentColor" strokeWidth="1.6" />
                <polygon points="20,4 27,8 20,12" fill="currentColor" />
              </svg>
            </div>
          ))}
          <Badge variant="secondary" className="font-mono text-[10px]">
            NULL
          </Badge>
        </div>
      )}
    </Card>
  )
}

function StackView({ snap }: { snap: StackSnapshot }) {
  const reversed = [...snap.items].reverse()
  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Stack (LIFO)
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          size = {snap.items.length}
        </span>
      </div>

      <div className="mx-auto flex w-full max-w-xs flex-col items-center">
        {reversed.length === 0 ? (
          <div className="w-full rounded-b-xl border-x-2 border-b-2 border-dashed border-border py-8 text-center font-mono text-xs text-muted-foreground">
            Empty Stack
          </div>
        ) : (
          <div className="flex w-full flex-col gap-1.5 rounded-b-xl border-x-2 border-b-2 border-border/80 bg-muted/20 p-3">
            {reversed.map((item, idx) => {
              const isTop = idx === 0
              const stackIdx = snap.items.length - 1 - idx
              return (
                <div
                  key={`${stackIdx}_${String(item)}`}
                  className={cn(
                    'flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition-all',
                    isTop ? highlightBoxClasses(snap.highlightTop) : 'border-border bg-card',
                  )}
                >
                  <span className="font-semibold">{String(item ?? 'null')}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {isTop ? 'TOP' : `[${stackIdx}]`}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}

function QueueView({ snap }: { snap: QueueSnapshot }) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Queue (FIFO)
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          size = {snap.items.length}
        </span>
      </div>

      {snap.items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-6 text-center font-mono text-xs text-muted-foreground">
          Empty Queue (FRONT == REAR)
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border-y-2 border-border/80 bg-muted/20 p-3">
          <Badge variant="outline" className="font-mono text-[10px]">
            FRONT
          </Badge>
          {snap.items.map((item, idx) => {
            const isFront = idx === 0
            const isRear = idx === snap.items.length - 1
            const role = isFront
              ? snap.highlightFront
              : isRear
                ? snap.highlightRear
                : undefined
            return (
              <div
                key={`${idx}_${String(item)}`}
                className={cn(
                  'rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition-all',
                  highlightBoxClasses(role),
                )}
              >
                {String(item ?? 'null')}
              </div>
            )
          })}
          <Badge variant="outline" className="font-mono text-[10px]">
            REAR
          </Badge>
        </div>
      )}
    </Card>
  )
}

interface TreeLayoutPos {
  node: BinaryTreeNodeSnap
  x: number
  y: number
}

function layoutBinaryTree(snap: BinaryTreeSnapshot): {
  positions: Map<string, TreeLayoutPos>
  width: number
  height: number
} {
  const positions = new Map<string, TreeLayoutPos>()
  if (!snap.rootId || !snap.nodes[snap.rootId]) {
    return { positions, width: 420, height: 220 }
  }

  let cursor = 0
  let maxDepth = 0

  const walk = (id: string | null, depth: number) => {
    if (!id || !snap.nodes[id]) return
    const node = snap.nodes[id]
    walk(node.leftId, depth + 1)
    const x = 44 + cursor * 66
    const y = 40 + depth * 72
    positions.set(id, { node, x, y })
    cursor += 1
    maxDepth = Math.max(maxDepth, depth)
    walk(node.rightId, depth + 1)
  }

  walk(snap.rootId, 0)
  return {
    positions,
    width: Math.max(420, cursor * 66 + 40),
    height: Math.max(220, (maxDepth + 1) * 72 + 42),
  }
}

function BinaryTreeView({ snap }: { snap: BinaryTreeSnapshot }) {
  const { positions, width, height } = layoutBinaryTree(snap)
  const count = Object.keys(snap.nodes).length

  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Binary Search Tree
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">{count} nodes</span>
      </div>

      {count === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-8 text-center font-mono text-xs text-muted-foreground">
          Empty Binary Tree
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border/70 bg-gradient-to-br from-muted/60 to-muted/20 p-3 shadow-inner">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ minWidth: Math.min(width, 460), height }}
            className="mx-auto block w-full max-w-full text-foreground"
          >
            {Array.from(positions.values()).map(({ node, x, y }) => {
              const left = node.leftId ? positions.get(node.leftId) : undefined
              const right = node.rightId ? positions.get(node.rightId) : undefined
              return (
                <g key={`edges_${node.id}`} className="text-muted-foreground/70">
                  {left && (
                    <line
                      x1={x}
                      y1={y}
                      x2={left.x}
                      y2={left.y}
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                  )}
                  {right && (
                    <line
                      x1={x}
                      y1={y}
                      x2={right.x}
                      y2={right.y}
                      stroke="currentColor"
                      strokeWidth="1.8"
                    />
                  )}
                </g>
              )
            })}

            {Array.from(positions.values()).map(({ node, x, y }) => {
              const { stroke, fillClass } = highlightStrokeFill(node.highlight)
              return (
                <g key={node.id}>
                  <circle
                    cx={x}
                    cy={y}
                    r="20"
                    stroke={stroke}
                    strokeWidth={node.highlight ? 2.5 : 1.7}
                    className={cn(fillClass, 'transition-all')}
                  />
                  <text
                    x={x}
                    y={y + 4}
                    textAnchor="middle"
                    className="fill-foreground font-mono text-xs font-semibold"
                  >
                    {String(node.value)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      {snap.traversalOrder && snap.traversalOrder.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">In-order:</span>
          {snap.traversalOrder.map((val, idx) => (
            <Badge key={`${idx}_${String(val)}`} variant="outline" className="text-[10px]">
              {String(val)}
            </Badge>
          ))}
        </div>
      )}
    </Card>
  )
}

function GraphView({ snap }: { snap: GraphSnapshot }) {
  const width = 540
  const height = 280
  const cx = width / 2
  const cy = height / 2
  const radius = Math.min(width, height) * 0.34

  const coords = new Map<string, { x: number; y: number }>()
  const total = Math.max(1, snap.nodes.length)
  snap.nodes.forEach((node, idx) => {
    const angle = (idx / total) * Math.PI * 2 - Math.PI / 2
    coords.set(node.id, {
      x: snap.nodes.length === 1 ? cx : cx + Math.cos(angle) * radius,
      y: snap.nodes.length === 1 ? cy : cy + Math.sin(angle) * radius,
    })
  })

  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            {snap.directed ? 'Directed Graph' : 'Undirected Graph'}
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          {snap.nodes.length} vertices · {snap.edges.length} edges
        </span>
      </div>

      {snap.nodes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border py-8 text-center font-mono text-xs text-muted-foreground">
          Empty Graph
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border/70 bg-gradient-to-br from-muted/60 to-muted/20 p-3 shadow-inner">
          <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto block w-full max-w-[560px] text-foreground">
            <defs>
              <marker
                id="ds-graph-arrow"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill="currentColor" />
              </marker>
              <marker
                id="ds-graph-arrow-active"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill="#6366F1" />
              </marker>
            </defs>

            {snap.edges.map((edge, idx) => {
              const p1 = coords.get(edge.from)
              const p2 = coords.get(edge.to)
              if (!p1 || !p2) return null

              const dx = p2.x - p1.x
              const dy = p2.y - p1.y
              const dist = Math.max(1, Math.hypot(dx, dy))
              const nodeR = 22
              const x1 = p1.x + (dx / dist) * nodeR
              const y1 = p1.y + (dy / dist) * nodeR
              const x2 = p2.x - (dx / dist) * nodeR
              const y2 = p2.y - (dy / dist) * nodeR
              const midX = (x1 + x2) / 2
              const midY = (y1 + y2) / 2
              const isHighlighted = Boolean(edge.highlight)

              return (
                <g key={`${edge.from}_${edge.to}_${idx}`} className="text-muted-foreground">
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={isHighlighted ? '#6366F1' : 'currentColor'}
                    strokeWidth={isHighlighted ? 2.5 : 1.7}
                    markerEnd={
                      edge.directed
                        ? isHighlighted
                          ? 'url(#ds-graph-arrow-active)'
                          : 'url(#ds-graph-arrow)'
                        : undefined
                    }
                  />
                  {edge.weight !== undefined && (
                    <g>
                      <circle cx={midX} cy={midY} r="9" className="fill-background stroke-border" />
                      <text
                        x={midX}
                        y={midY + 3.5}
                        textAnchor="middle"
                        className="fill-muted-foreground font-mono text-[10px]"
                      >
                        {edge.weight}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}

            {snap.nodes.map((node) => {
              const pt = coords.get(node.id)
              if (!pt) return null
              const { stroke, fillClass } = highlightStrokeFill(node.highlight)
              return (
                <g key={node.id}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="21"
                    stroke={stroke}
                    strokeWidth={node.highlight ? 2.5 : 1.8}
                    className={cn(fillClass, 'transition-all')}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 4}
                    textAnchor="middle"
                    className="fill-foreground font-mono text-xs font-semibold"
                  >
                    {node.label}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      {snap.traversalOrder && snap.traversalOrder.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <span className="font-semibold text-foreground">Visited:</span>
          {snap.traversalOrder.map((id, idx) => (
            <div key={`${id}_${idx}`} className="flex items-center gap-1">
              <Badge variant="outline" className="text-[10px]">
                {id}
              </Badge>
              {idx < snap.traversalOrder!.length - 1 && <span>-&gt;</span>}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function HashMapView({ snap }: { snap: HashMapSnapshot }) {
  return (
    <Card className="overflow-hidden border-border/80 bg-card/95 p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            Hash Map ({snap.capacity} buckets)
          </Badge>
          <span className="font-mono text-xs font-semibold text-foreground">{snap.name}</span>
        </div>
        {snap.lastHashedKey && (
          <Badge variant="outline" className="font-mono text-[10px]">
            hash(&quot;{snap.lastHashedKey.key}&quot;) = bucket[{snap.lastHashedKey.bucket}]
          </Badge>
        )}
      </div>

      <div className="space-y-2">
        {snap.buckets.map((bucket, idx) => {
          const isTargetBucket = snap.lastHashedKey?.bucket === idx
          return (
            <div key={idx} className="flex items-center gap-2">
              <div
                className={cn(
                  'flex w-16 shrink-0 items-center justify-center rounded-md border py-1.5 font-mono text-[11px] font-semibold',
                  isTargetBucket
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                    : 'border-border bg-muted/40 text-muted-foreground',
                )}
              >
                [{idx}]
              </div>
              <span className="font-mono text-xs text-muted-foreground">-&gt;</span>
              {bucket.length === 0 ? (
                <span className="font-mono text-[11px] text-muted-foreground/60">empty</span>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {bucket.map((entry, entryIdx) => (
                    <div key={entry.key} className="flex items-center gap-1.5">
                      <div
                        className={cn(
                          'rounded-md border px-2.5 py-1 font-mono text-xs transition-all',
                          highlightBoxClasses(entry.highlight),
                        )}
                      >
                        <span className="font-semibold">{entry.key}</span>
                        <span className="mx-1 text-muted-foreground">:</span>
                        <span>{String(entry.value ?? 'null')}</span>
                      </div>
                      {entryIdx < bucket.length - 1 && (
                        <span className="font-mono text-xs text-muted-foreground">-&gt;</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

export function StructureVisualizer({ structures }: { structures: StructureSnapshot[] }) {
  if (structures.length === 0) {
    return (
      <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-card/80 p-8 text-center shadow-sm">
        <span className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <span className="font-mono text-lg font-semibold">&lt;/&gt;</span>
        </span>
        <p className="text-sm font-semibold text-foreground">Ready to visualize</p>
        <p className="mt-1 max-w-md text-xs text-muted-foreground">
          Write code using <code className="font-mono">DSArray</code>,{' '}
          <code className="font-mono">LinkedList</code>, <code className="font-mono">Stack</code>,{' '}
          <code className="font-mono">Queue</code>, <code className="font-mono">BinaryTree</code>,{' '}
          <code className="font-mono">Graph</code>, <code className="font-mono">HashMap</code>, or
          plain JS arrays, then click <strong>Run</strong>.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {structures.map((snap, idx) => {
        const key = `${snap.kind}_${snap.name}_${idx}`
        switch (snap.kind) {
          case 'array':
            return <ArrayView key={key} snap={snap} />
          case 'linked_list':
            return <LinkedListView key={key} snap={snap} />
          case 'stack':
            return <StackView key={key} snap={snap} />
          case 'queue':
            return <QueueView key={key} snap={snap} />
          case 'binary_tree':
            return <BinaryTreeView key={key} snap={snap} />
          case 'graph':
            return <GraphView key={key} snap={snap} />
          case 'hash_map':
            return <HashMapView key={key} snap={snap} />
        }
      })}
    </div>
  )
}
