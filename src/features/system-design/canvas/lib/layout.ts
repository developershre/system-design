import { MODULE_MAP } from '@/features/system-design/catalog/lib/modules'
import type { DesignEdge, DesignGroup, DesignNode, GroupBounds } from '@/features/system-design/types'

export const NODE_WIDTH = 204
export const NODE_HEIGHT = 84

export interface GroupBox {
  left: number
  top: number
  width: number
  height: number
  memberCount: number
}

/**
 * Computes screen/world bounding enclosure for a group around its active member nodes
 * and optional explicit drawn `bounds`.
 */
export function computeGroupBox(
  group: DesignGroup,
  nodeById: Map<string, DesignNode>,
  project: (node: DesignNode) => { minX: number; minY: number; maxX: number; maxY: number },
  pad: { left: number; top: number; right: number; bottom: number },
  projectBounds?: (bounds: GroupBounds) => { minX: number; minY: number; maxX: number; maxY: number },
): GroupBox | null {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  let memberCount = 0

  for (const id of group.nodeIds) {
    const node = nodeById.get(id)
    if (!node) continue
    const box = project(node)
    if (box.minX < minX) minX = box.minX
    if (box.minY < minY) minY = box.minY
    if (box.maxX > maxX) maxX = box.maxX
    if (box.maxY > maxY) maxY = box.maxY
    memberCount++
  }

  let left = memberCount > 0 ? minX - pad.left : Number.POSITIVE_INFINITY
  let top = memberCount > 0 ? minY - pad.top : Number.POSITIVE_INFINITY
  let right = memberCount > 0 ? maxX + pad.right : Number.NEGATIVE_INFINITY
  let bottom = memberCount > 0 ? maxY + pad.bottom : Number.NEGATIVE_INFINITY

  if (group.bounds) {
    const areaBox = projectBounds
      ? projectBounds(group.bounds)
      : {
          minX: group.bounds.x,
          minY: group.bounds.y,
          maxX: group.bounds.x + group.bounds.width,
          maxY: group.bounds.y + group.bounds.height,
        }
    left = Math.min(left, areaBox.minX)
    top = Math.min(top, areaBox.minY)
    right = Math.max(right, areaBox.maxX)
    bottom = Math.max(bottom, areaBox.maxY)
  }

  if (!Number.isFinite(left) || !Number.isFinite(right)) return null
  return {
    left,
    top,
    width: Math.max(0.5, right - left),
    height: Math.max(0.5, bottom - top),
    memberCount,
  }
}

export function isNodeCenterInsideBounds(node: DesignNode, bounds: GroupBounds): boolean {
  const cx = node.x + NODE_WIDTH / 2
  const cy = node.y + NODE_HEIGHT / 2
  return (
    cx >= bounds.x &&
    cx <= bounds.x + bounds.width &&
    cy >= bounds.y &&
    cy <= bounds.y + bounds.height
  )
}

const COLUMN_START_X = 60
const COLUMN_GAP_X = 330
const ROW_START_Y = 60
const ROW_GAP_Y = 210

/**
 * Arranges nodes left-to-right using edge-aware topological layering plus module
 * tier hints, and reduces edge crossings with a barycenter pass per column.
 */
export function autoLayoutNodes(
  nodes: DesignNode[],
  edges: DesignEdge[] = [],
): DesignNode[] {
  if (nodes.length === 0) return []

  const nodeIds = new Set(nodes.map((n) => n.id))
  const outgoing = new Map<string, string[]>()
  const incoming = new Map<string, string[]>()
  const inDegree = new Map<string, number>()

  for (const node of nodes) {
    outgoing.set(node.id, [])
    incoming.set(node.id, [])
    inDegree.set(node.id, 0)
  }

  for (const edge of edges) {
    if (edge.from === edge.to) continue
    if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) continue
    outgoing.get(edge.from)!.push(edge.to)
    incoming.get(edge.to)!.push(edge.from)
    inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1)
  }

  // Assign topological column (longest DAG path seeded by architectural role column)
  const colById = new Map<string, number>()
  for (const node of nodes) {
    colById.set(node.id, MODULE_MAP[node.type]?.column ?? 2)
  }

  // Relax columns along edges iteratively (up to nodes.length passes) ignoring back-edges
  // determined by natural module column when cycles exist
  for (let pass = 0; pass < nodes.length; pass++) {
    let changed = false
    for (const edge of edges) {
      if (edge.from === edge.to) continue
      if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) continue

      const fromCol = colById.get(edge.from) ?? 0
      const toCol = colById.get(edge.to) ?? 0
      const fromBase = MODULE_MAP[nodes.find((n) => n.id === edge.from)!.type]?.column ?? 2
      const toBase = MODULE_MAP[nodes.find((n) => n.id === edge.to)!.type]?.column ?? 2

      // Respect deliberate feedback loops (e.g. cache -> client) without pushing columns backward forever
      const isStrictFeedback = fromBase > toBase && toCol <= fromCol && pass > 0
      if (!isStrictFeedback && toCol <= fromCol && fromCol < 7) {
        colById.set(edge.to, fromCol + 1)
        changed = true
      }
    }
    if (!changed) break
  }

  // Normalize columns so leftmost starts at 0 and gaps aren't huge
  const rawCols = Array.from(new Set(colById.values())).sort((a, b) => a - b)
  const compactColMap = new Map<number, number>(rawCols.map((c, idx) => [c, idx]))

  const buckets = new Map<number, DesignNode[]>()
  for (const node of nodes) {
    const col = compactColMap.get(colById.get(node.id) ?? 0) ?? 0
    const list = buckets.get(col) ?? []
    list.push(node)
    buckets.set(col, list)
  }

  // Order rows column-by-column using barycenter of already-placed parent rows
  const sortedCols = Array.from(buckets.keys()).sort((a, b) => a - b)
  const rowIndexById = new Map<string, number>()

  for (const col of sortedCols) {
    const list = buckets.get(col) ?? []
    list.sort((a, b) => {
      const aParents = (incoming.get(a.id) ?? []).filter((pid) => rowIndexById.has(pid))
      const bParents = (incoming.get(b.id) ?? []).filter((pid) => rowIndexById.has(pid))

      if (aParents.length > 0 && bParents.length > 0) {
        const aAvg = aParents.reduce((s, pid) => s + rowIndexById.get(pid)!, 0) / aParents.length
        const bAvg = bParents.reduce((s, pid) => s + rowIndexById.get(pid)!, 0) / bParents.length
        if (Math.abs(aAvg - bAvg) > 0.05) return aAvg - bAvg
      } else if (aParents.length > 0 !== bParents.length > 0) {
        return aParents.length > 0 ? -1 : 1
      }

      const aBase = MODULE_MAP[a.type]?.column ?? 2
      const bBase = MODULE_MAP[b.type]?.column ?? 2
      if (aBase !== bBase) return aBase - bBase
      return a.name.localeCompare(b.name)
    })

    list.forEach((node, idx) => {
      rowIndexById.set(node.id, idx)
    })
  }

  let maxCount = 1
  for (const list of buckets.values()) {
    if (list.length > maxCount) maxCount = list.length
  }

  const maxSpan = maxCount * ROW_GAP_Y
  const positions = new Map<string, { x: number; y: number }>()

  for (const col of sortedCols) {
    const list = buckets.get(col) ?? []
    const colSpan = list.length * ROW_GAP_Y
    const offsetY = Math.max(0, Math.round((maxSpan - colSpan) / 2))
    const staggerY = col % 2 === 1 ? 45 : 0

    list.forEach((node, rowIdx) => {
      positions.set(node.id, {
        x: COLUMN_START_X + col * COLUMN_GAP_X,
        y: ROW_START_Y + offsetY + staggerY + rowIdx * ROW_GAP_Y,
      })
    })
  }

  return nodes.map((node) => {
    const pos = positions.get(node.id)
    return pos ? { ...node, x: pos.x, y: pos.y } : node
  })
}
