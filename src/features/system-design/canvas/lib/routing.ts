import type { DesignEdge, DesignNode } from '@/features/system-design/types'

export interface Point2D {
  x: number
  y: number
}

export interface ComputedRoute {
  edgeId: string
  d: string
  points?: Point2D[]
  sx: number
  sy: number
  ex: number
  ey: number
  mx: number
  my: number
  junction?: Point2D
  isCustom?: boolean
}

export interface SplitJunction {
  key: string
  x: number
  y: number
  edgeIds: string[]
}

const CORNER_RADIUS = 12

/**
 * Intersects an isometric diamond perimeter centered at (cx, cy) along direction (dx, dy).
 */
export function intersectIsoDiamond(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  halfW: number,
  halfH: number,
): Point2D {
  if (dx === 0 && dy === 0) return { x: cx, y: cy }
  const denom = Math.abs(dx) / halfW + Math.abs(dy) / halfH
  const t = denom > 0 ? 1 / denom : 1
  return { x: cx + dx * t, y: cy + dy * t }
}

function dedupePolyline(points: Point2D[]): Point2D[] {
  const out: Point2D[] = []
  for (const pt of points) {
    const prev = out[out.length - 1]
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 2.5) {
      out.push(pt)
    }
  }
  return out
}

/**
 * Converts a polyline of points into an SVG path with straight segments
 * and smooth rounded fillets at every bend.
 */
function buildFilletedPolyline(rawPoints: Point2D[], radius = CORNER_RADIUS): string {
  const points = dedupePolyline(rawPoints)
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`
  }

  const parts: string[] = [`M ${points[0].x} ${points[0].y}`]

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    const v1x = curr.x - prev.x
    const v1y = curr.y - prev.y
    const len1 = Math.hypot(v1x, v1y)

    const v2x = next.x - curr.x
    const v2y = next.y - curr.y
    const len2 = Math.hypot(v2x, v2y)

    if (len1 < 2 || len2 < 2) {
      parts.push(`L ${curr.x} ${curr.y}`)
      continue
    }

    const r = Math.min(radius, len1 * 0.42, len2 * 0.42)
    const pIn = {
      x: curr.x - (v1x / len1) * r,
      y: curr.y - (v1y / len1) * r,
    }
    const pOut = {
      x: curr.x + (v2x / len2) * r,
      y: curr.y + (v2y / len2) * r,
    }

    parts.push(`L ${pIn.x} ${pIn.y} Q ${curr.x} ${curr.y} ${pOut.x} ${pOut.y}`)
  }

  const last = points[points.length - 1]
  parts.push(`L ${last.x} ${last.y}`)
  return parts.join(' ')
}

function getLongestSegmentMidpoint(points: Point2D[]): Point2D {
  if (points.length < 2) return points[0] ?? { x: 0, y: 0 }
  let bestLen = -1
  let bestMid = {
    x: (points[0].x + points[1].x) / 2,
    y: (points[0].y + points[1].y) / 2,
  }
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len > bestLen) {
      bestLen = len
      bestMid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
  }
  return bestMid
}

/**
 * Counts how many unrelated obstacle boxes a polyline intersects so auto-routing
 * can pick the cleaner side when an obstacle sits in the default path.
 */
function countPolylineBoxHits(
  points: Point2D[],
  obstacles: Array<{ cx: number; cy: number; rx: number; ry: number }>,
): number {
  let hits = 0
  for (const box of obstacles) {
    let hitBox = false
    for (let i = 0; i < points.length - 1 && !hitBox; i++) {
      const a = points[i]
      const b = points[i + 1]
      const steps = Math.max(4, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 28))
      for (let s = 1; s < steps; s++) {
        const t = s / steps
        const px = a.x + (b.x - a.x) * t
        const py = a.y + (b.y - a.y) * t
        if (Math.abs(px - box.cx) < box.rx && Math.abs(py - box.cy) < box.ry) {
          hitBox = true
          break
        }
      }
    }
    if (hitBox) hits++
  }
  return hits
}

/**
 * Decomposes a single isometric leg between two arbitrary screen points strictly along 2:1 grid vectors.
 */
function buildIsoLegPoints(
  fromPt: Point2D,
  toPt: Point2D,
  preferAxis: 'e1' | 'e2',
): Point2D[] {
  const dx = toPt.x - fromPt.x
  const dy = toPt.y - fromPt.y
  const a = (dx + 2 * dy) / 2
  const b = (dx - 2 * dy) / 2

  if (Math.abs(a) < 4 || Math.abs(b) < 4) {
    return [fromPt, toPt]
  }

  if (preferAxis === 'e1') {
    const corner: Point2D = { x: fromPt.x + a, y: fromPt.y + a * 0.5 }
    return [fromPt, corner, toPt]
  }

  const corner: Point2D = { x: fromPt.x + b, y: fromPt.y - b * 0.5 }
  return [fromPt, corner, toPt]
}

/**
 * Builds a pure 2:1 isometric bended polyline between two centers (never cuts diagonally
 * across grid diamonds; every segment strictly follows e1=(1, 0.5) or e2=(1, -0.5)).
 */
function routeBendedIso(
  fromC: { cx: number; cy: number },
  toC: { cx: number; cy: number },
  halfW: number,
  halfH: number,
  preferAxis: 'e1' | 'e2',
): { points: Point2D[]; sx: number; sy: number; ex: number; ey: number } {
  const dx = toC.cx - fromC.cx
  const dy = toC.cy - fromC.cy

  const a = (dx + 2 * dy) / 2
  const b = (dx - 2 * dy) / 2
  const minClearance = 68

  if (Math.abs(a) >= minClearance && Math.abs(b) >= minClearance) {
    if (preferAxis === 'e1') {
      const dir1 = { x: Math.sign(a), y: 0.5 * Math.sign(a) }
      const dir2 = { x: Math.sign(b), y: -0.5 * Math.sign(b) }
      const startPt = intersectIsoDiamond(fromC.cx, fromC.cy, dir1.x, dir1.y, halfW, halfH)
      const endPt = intersectIsoDiamond(toC.cx, toC.cy, -dir2.x, -dir2.y, halfW, halfH)
      const corner: Point2D = { x: fromC.cx + a, y: fromC.cy + a * 0.5 }
      return {
        points: [startPt, corner, endPt],
        sx: startPt.x,
        sy: startPt.y,
        ex: endPt.x,
        ey: endPt.y,
      }
    }

    const dir1 = { x: Math.sign(b), y: -0.5 * Math.sign(b) }
    const dir2 = { x: Math.sign(a), y: 0.5 * Math.sign(a) }
    const startPt = intersectIsoDiamond(fromC.cx, fromC.cy, dir1.x, dir1.y, halfW, halfH)
    const endPt = intersectIsoDiamond(toC.cx, toC.cy, -dir2.x, -dir2.y, halfW, halfH)
    const corner: Point2D = { x: fromC.cx + b, y: fromC.cy - b * 0.5 }
    return {
      points: [startPt, corner, endPt],
      sx: startPt.x,
      sy: startPt.y,
      ex: endPt.x,
      ey: endPt.y,
    }
  }

  const useE1 = preferAxis === 'e1'
  const longDir = useE1
    ? { x: Math.sign(a) || 1, y: 0.5 * (Math.sign(a) || 1) }
    : { x: Math.sign(b) || 1, y: -0.5 * (Math.sign(b) || 1) }

  const startPt = intersectIsoDiamond(fromC.cx, fromC.cy, longDir.x, longDir.y, halfW, halfH)
  const endPt = intersectIsoDiamond(toC.cx, toC.cy, -longDir.x, -longDir.y, halfW, halfH)

  const edx = endPt.x - startPt.x
  const edy = endPt.y - startPt.y
  const ea = (edx + 2 * edy) / 2
  const eb = (edx - 2 * edy) / 2

  if (Math.abs(ea) < 4 || Math.abs(eb) < 4) {
    return {
      points: [startPt, endPt],
      sx: startPt.x,
      sy: startPt.y,
      ex: endPt.x,
      ey: endPt.y,
    }
  }

  if (useE1) {
    const p1: Point2D = { x: startPt.x + ea * 0.5, y: startPt.y + ea * 0.25 }
    const p2: Point2D = { x: p1.x + eb, y: p1.y - eb * 0.5 }
    return {
      points: [startPt, p1, p2, endPt],
      sx: startPt.x,
      sy: startPt.y,
      ex: endPt.x,
      ey: endPt.y,
    }
  }

  const p1: Point2D = { x: startPt.x + eb * 0.5, y: startPt.y - eb * 0.25 }
  const p2: Point2D = { x: p1.x + ea, y: p1.y + ea * 0.5 }
  return {
    points: [startPt, p1, p2, endPt],
    sx: startPt.x,
    sy: startPt.y,
    ex: endPt.x,
    ey: endPt.y,
  }
}

/**
 * Routes an isometric edge through a user-arranged waypoint while maintaining strict 2:1 bends.
 */
function routeIsoViaWaypoint(
  fromC: { cx: number; cy: number },
  toC: { cx: number; cy: number },
  wpC: { cx: number; cy: number },
  halfW: number,
  halfH: number,
  flipped: boolean,
): ComputedRoute & { points: Point2D[] } {
  const dx1 = wpC.cx - fromC.cx
  const dy1 = wpC.cy - fromC.cy
  const a1 = (dx1 + 2 * dy1) / 2
  const b1 = (dx1 - 2 * dy1) / 2
  const pref1Base: 'e1' | 'e2' = Math.abs(a1) >= Math.abs(b1) ? 'e1' : 'e2'
  const pref1: 'e1' | 'e2' = flipped ? (pref1Base === 'e1' ? 'e2' : 'e1') : pref1Base

  const exitDir =
    pref1 === 'e1'
      ? { x: Math.sign(a1) || 1, y: 0.5 * (Math.sign(a1) || 1) }
      : { x: Math.sign(b1) || 1, y: -0.5 * (Math.sign(b1) || 1) }

  const dx2 = toC.cx - wpC.cx
  const dy2 = toC.cy - wpC.cy
  const a2 = (dx2 + 2 * dy2) / 2
  const b2 = (dx2 - 2 * dy2) / 2
  const pref2Base: 'e1' | 'e2' = Math.abs(a2) >= Math.abs(b2) ? 'e1' : 'e2'
  const pref2: 'e1' | 'e2' = flipped ? (pref2Base === 'e1' ? 'e2' : 'e1') : pref2Base

  const endDir =
    pref2 === 'e1'
      ? { x: -(Math.sign(b2) || Math.sign(a2) || 1), y: 0.5 * (Math.sign(b2) || -(Math.sign(a2) || 1)) }
      : { x: -(Math.sign(a2) || Math.sign(b2) || 1), y: -0.5 * (Math.sign(a2) || -(Math.sign(b2) || 1)) }

  const startPt = intersectIsoDiamond(fromC.cx, fromC.cy, exitDir.x, exitDir.y, halfW, halfH)
  const entryAxis = Math.abs(a2) >= Math.abs(b2) ? 'e1' : 'e2'
  const safeEndDir =
    entryAxis === 'e1'
      ? { x: -(Math.sign(a2) || 1), y: -0.5 * (Math.sign(a2) || 1) }
      : { x: -(Math.sign(b2) || 1), y: 0.5 * (Math.sign(b2) || 1) }
  const endPt = intersectIsoDiamond(
    toC.cx,
    toC.cy,
    Math.abs(a2) >= 20 && Math.abs(b2) >= 20 ? safeEndDir.x : endDir.x,
    Math.abs(a2) >= 20 && Math.abs(b2) >= 20 ? safeEndDir.y : endDir.y,
    halfW,
    halfH,
  )

  const wpPoint: Point2D = { x: wpC.cx, y: wpC.cy }
  const leg1 = buildIsoLegPoints(startPt, wpPoint, pref1)
  const leg2 = buildIsoLegPoints(wpPoint, endPt, pref2)
  const points = dedupePolyline([...leg1, ...leg2.slice(1)])

  return {
    edgeId: '',
    points,
    d: buildFilletedPolyline(points),
    sx: startPt.x,
    sy: startPt.y,
    ex: endPt.x,
    ey: endPt.y,
    mx: wpC.cx,
    my: wpC.cy,
    isCustom: true,
  }
}

/**
 * Computes strictly 2:1 isometric bended routes for all visible edges,
 * honoring user-arranged waypoints, bend flips, and obstacle avoidance.
 */
export function computeIsometricRoutes(
  edges: DesignEdge[],
  nodeById: Map<string, DesignNode>,
  getCenter: (node: DesignNode) => { cx: number; cy: number },
  halfW: number,
  halfH: number,
): { routes: Map<string, ComputedRoute>; junctions: SplitJunction[] } {
  const routes = new Map<string, ComputedRoute>()
  const junctions: SplitJunction[] = []

  const allBoxes = Array.from(nodeById.entries()).map(([id, node]) => {
    const c = getCenter(node)
    return { id, cx: c.cx, cy: c.cy, rx: halfW * 1.15, ry: halfH * 1.25 }
  })

  type EdgeInfo = {
    edge: DesignEdge
    fromC: { cx: number; cy: number }
    toC: { cx: number; cy: number }
    a: number
    b: number
    dirKey: string
    primaryAxis: 'e1' | 'e2'
    primarySign: 1 | -1
    hasReverse: boolean
  }

  const customEdges: DesignEdge[] = []
  const groups = new Map<string, EdgeInfo[]>()

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from)
    const toNode = nodeById.get(edge.to)
    if (!fromNode || !toNode) continue

    if (edge.waypoint) {
      customEdges.push(edge)
      continue
    }

    const fromC = getCenter(fromNode)
    const toC = getCenter(toNode)
    const dx = toC.cx - fromC.cx
    const dy = toC.cy - fromC.cy

    const a = (dx + 2 * dy) / 2
    const b = (dx - 2 * dy) / 2

    const primaryAxis: 'e1' | 'e2' = Math.abs(a) >= Math.abs(b) ? 'e1' : 'e2'
    const primaryVal = primaryAxis === 'e1' ? a : b
    const primarySign: 1 | -1 = primaryVal >= 0 ? 1 : -1

    // Edges with explicit routeBend === 'flip' break out of shared trunk so user controls bend individually
    const dirKey =
      edge.routeBend === 'flip'
        ? `flip::${edge.id}`
        : `${edge.from}::${primaryAxis}:${primarySign}`
    const hasReverse = edges.some((o) => o.from === edge.to && o.to === edge.from)

    const list = groups.get(dirKey) ?? []
    list.push({
      edge,
      fromC,
      toC,
      a,
      b,
      dirKey,
      primaryAxis,
      primarySign,
      hasReverse,
    })
    groups.set(dirKey, list)
  }

  // 1. Custom waypoint-arranged routes
  for (const edge of customEdges) {
    const fromNode = nodeById.get(edge.from)!
    const toNode = nodeById.get(edge.to)!
    const fromC = getCenter(fromNode)
    const toC = getCenter(toNode)
    const wpC = getCenter({
      id: edge.id,
      type: fromNode.type,
      name: '',
      desc: '',
      x: edge.waypoint!.x,
      y: edge.waypoint!.y,
    })

    const routed = routeIsoViaWaypoint(
      fromC,
      toC,
      wpC,
      halfW,
      halfH,
      edge.routeBend === 'flip',
    )
    routes.set(edge.id, { ...routed, edgeId: edge.id })
  }

  // 2. Shared trunks & obstacle-aware auto-routed edges
  for (const [dirKey, list] of groups.entries()) {
    if (list.length >= 2) {
      const sample = list[0]
      const basisVec =
        sample.primaryAxis === 'e1'
          ? { x: sample.primarySign * 1, y: sample.primarySign * 0.5 }
          : { x: sample.primarySign * 1, y: sample.primarySign * -0.5 }
      const basisNorm = Math.hypot(basisVec.x, basisVec.y)
      const unitDir = { x: basisVec.x / basisNorm, y: basisVec.y / basisNorm }

      const startPt = intersectIsoDiamond(
        sample.fromC.cx,
        sample.fromC.cy,
        unitDir.x,
        unitDir.y,
        halfW,
        halfH,
      )

      const minSpan = Math.min(
        ...list.map((item) => {
          const endPt = intersectIsoDiamond(
            item.toC.cx,
            item.toC.cy,
            -unitDir.x,
            -unitDir.y,
            halfW,
            halfH,
          )
          return Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y)
        }),
      )

      if (minSpan >= 48) {
        const trunkLen = Math.min(40, Math.max(22, minSpan * 0.25))
        const junction: Point2D = {
          x: startPt.x + unitDir.x * trunkLen,
          y: startPt.y + unitDir.y * trunkLen,
        }

        junctions.push({
          key: dirKey,
          x: junction.x,
          y: junction.y,
          edgeIds: list.map((l) => l.edge.id),
        })

        for (const item of list) {
          const jdx = item.toC.cx - junction.x
          const jdy = item.toC.cy - junction.y
          const jaRaw = (jdx + 2 * jdy) / 2
          const jbRaw = (jdx - 2 * jdy) / 2

          const entryDir =
            item.primaryAxis === 'e1'
              ? {
                  x: Math.sign(jaRaw) || item.primarySign,
                  y: 0.5 * (Math.sign(jaRaw) || item.primarySign),
                }
              : {
                  x: Math.sign(jbRaw) || item.primarySign,
                  y: -0.5 * (Math.sign(jbRaw) || item.primarySign),
                }

          const endPt = intersectIsoDiamond(
            item.toC.cx,
            item.toC.cy,
            -entryDir.x,
            -entryDir.y,
            halfW,
            halfH,
          )

          const edx = endPt.x - junction.x
          const edy = endPt.y - junction.y
          const ea = (edx + 2 * edy) / 2
          const eb = (edx - 2 * edy) / 2

          const pts: Point2D[] = [startPt, junction]

          if (item.primaryAxis === 'e1' && Math.abs(eb) >= 4) {
            pts.push({ x: junction.x + eb, y: junction.y - eb * 0.5 })
          } else if (item.primaryAxis === 'e2' && Math.abs(ea) >= 4) {
            pts.push({ x: junction.x + ea, y: junction.y + ea * 0.5 })
          }

          pts.push(endPt)

          const branchPoints = pts.slice(1)
          const mid = getLongestSegmentMidpoint(branchPoints)

          routes.set(item.edge.id, {
            edgeId: item.edge.id,
            d: buildFilletedPolyline(pts),
            points: pts,
            sx: startPt.x,
            sy: startPt.y,
            ex: endPt.x,
            ey: endPt.y,
            mx: mid.x,
            my: mid.y,
            junction,
          })
        }
        continue
      }
    }

    for (const item of list) {
      const baseAxis: 'e1' | 'e2' =
        item.hasReverse && item.edge.from > item.edge.to
          ? item.primaryAxis === 'e1'
            ? 'e2'
            : 'e1'
          : item.primaryAxis

      const altAxis: 'e1' | 'e2' = baseAxis === 'e1' ? 'e2' : 'e1'
      const primaryRoute = routeBendedIso(item.fromC, item.toC, halfW, halfH, baseAxis)
      const altRoute = routeBendedIso(item.fromC, item.toC, halfW, halfH, altAxis)

      let chosen = primaryRoute
      if (item.edge.routeBend === 'flip') {
        chosen = altRoute
      } else {
        const obstacles = allBoxes.filter(
          (b) => b.id !== item.edge.from && b.id !== item.edge.to,
        )
        const hitsPrimary = countPolylineBoxHits(primaryRoute.points, obstacles)
        if (hitsPrimary > 0) {
          const hitsAlt = countPolylineBoxHits(altRoute.points, obstacles)
          if (hitsAlt < hitsPrimary) {
            chosen = altRoute
          }
        }
      }

      const mid = getLongestSegmentMidpoint(chosen.points)

      routes.set(item.edge.id, {
        edgeId: item.edge.id,
        d: buildFilletedPolyline(chosen.points),
        points: chosen.points,
        sx: chosen.sx,
        sy: chosen.sy,
        ex: chosen.ex,
        ey: chosen.ey,
        mx: mid.x,
        my: mid.y,
        isCustom: item.edge.routeBend === 'flip',
      })
    }
  }

  return { routes, junctions }
}

function intersectRectBorder(
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  halfW: number,
  halfH: number,
): Point2D {
  if (dx === 0 && dy === 0) return { x: cx, y: cy }
  const sx = dx !== 0 ? halfW / Math.abs(dx) : Number.POSITIVE_INFINITY
  const sy = dy !== 0 ? halfH / Math.abs(dy) : Number.POSITIVE_INFINITY
  const t = Math.min(sx, sy)
  return { x: cx + dx * t, y: cy + dy * t }
}

function build2DOrthogonalRoute(
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  halfW: number,
  halfH: number,
  axis: 'x' | 'y',
  laneOffset: number,
): { points: Point2D[]; startPt: Point2D; endPt: Point2D } {
  const dx = cx2 - cx1
  const dy = cy2 - cy1
  const sign = (axis === 'x' ? dx : dy) >= 0 ? 1 : -1
  const exitDir = axis === 'x' ? { x: sign, y: 0 } : { x: 0, y: sign }
  const startRaw = intersectRectBorder(cx1, cy1, exitDir.x, exitDir.y, halfW, halfH)
  const endRaw = intersectRectBorder(cx2, cy2, -exitDir.x, -exitDir.y, halfW, halfH)

  const startPt =
    axis === 'x'
      ? { x: startRaw.x, y: startRaw.y + laneOffset }
      : { x: startRaw.x + laneOffset, y: startRaw.y }
  const endPt =
    axis === 'x'
      ? { x: endRaw.x, y: endRaw.y + laneOffset }
      : { x: endRaw.x + laneOffset, y: endRaw.y }

  const points: Point2D[] = [startPt]
  if (axis === 'x' && Math.abs(endPt.y - startPt.y) >= 4) {
    const midX = (startPt.x + endPt.x) / 2
    points.push({ x: midX, y: startPt.y }, { x: midX, y: endPt.y })
  } else if (axis === 'y' && Math.abs(endPt.x - startPt.x) >= 4) {
    const midY = (startPt.y + endPt.y) / 2
    points.push({ x: startPt.x, y: midY }, { x: endPt.x, y: midY })
  }
  points.push(endPt)
  return { points, startPt, endPt }
}

/**
 * Computes clean orthogonal bended 2D routes (horizontal/vertical segments with rounded corners),
 * honoring custom dragged waypoints, bend flips, and obstacle avoidance.
 */
export function computeOrthogonal2DRoutes(
  edges: DesignEdge[],
  nodeById: Map<string, DesignNode>,
  nodeWidth: number,
  nodeHeight: number,
): { routes: Map<string, ComputedRoute>; junctions: SplitJunction[] } {
  const routes = new Map<string, ComputedRoute>()
  const junctions: SplitJunction[] = []
  const halfW = nodeWidth / 2
  const halfH = nodeHeight / 2

  const allBoxes = Array.from(nodeById.entries()).map(([id, n]) => ({
    id,
    cx: n.x + halfW,
    cy: n.y + halfH,
    rx: halfW + 10,
    ry: halfH + 10,
  }))

  type Item = {
    edge: DesignEdge
    cx1: number
    cy1: number
    cx2: number
    cy2: number
    dx: number
    dy: number
    dirKey: string
    axis: 'x' | 'y'
    sign: 1 | -1
    hasReverse: boolean
  }

  const customEdges: DesignEdge[] = []
  const groups = new Map<string, Item[]>()

  for (const edge of edges) {
    const fromNode = nodeById.get(edge.from)
    const toNode = nodeById.get(edge.to)
    if (!fromNode || !toNode) continue

    if (edge.waypoint) {
      customEdges.push(edge)
      continue
    }

    const cx1 = fromNode.x + halfW
    const cy1 = fromNode.y + halfH
    const cx2 = toNode.x + halfW
    const cy2 = toNode.y + halfH
    const dx = cx2 - cx1
    const dy = cy2 - cy1

    const axis: 'x' | 'y' = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
    const sign: 1 | -1 = (axis === 'x' ? dx : dy) >= 0 ? 1 : -1
    const dirKey =
      edge.routeBend === 'flip' ? `flip::${edge.id}` : `${edge.from}::${axis}:${sign}`
    const hasReverse = edges.some((o) => o.from === edge.to && o.to === edge.from)

    const list = groups.get(dirKey) ?? []
    list.push({ edge, cx1, cy1, cx2, cy2, dx, dy, dirKey, axis, sign, hasReverse })
    groups.set(dirKey, list)
  }

  // 1. Custom waypoint-arranged 2D routes
  for (const edge of customEdges) {
    const fromNode = nodeById.get(edge.from)!
    const toNode = nodeById.get(edge.to)!
    const cx1 = fromNode.x + halfW
    const cy1 = fromNode.y + halfH
    const cx2 = toNode.x + halfW
    const cy2 = toNode.y + halfH
    const wpX = edge.waypoint!.x + halfW
    const wpY = edge.waypoint!.y + halfH
    const flipped = edge.routeBend === 'flip'

    const leg1AxisRaw: 'x' | 'y' = Math.abs(wpX - cx1) >= Math.abs(wpY - cy1) ? 'x' : 'y'
    const leg1Axis: 'x' | 'y' = flipped ? (leg1AxisRaw === 'x' ? 'y' : 'x') : leg1AxisRaw
    const dir1 =
      leg1Axis === 'x'
        ? { x: Math.sign(wpX - cx1) || 1, y: 0 }
        : { x: 0, y: Math.sign(wpY - cy1) || 1 }
    const startPt = intersectRectBorder(cx1, cy1, dir1.x, dir1.y, halfW, halfH)

    const leg2AxisRaw: 'x' | 'y' = Math.abs(cx2 - wpX) >= Math.abs(cy2 - wpY) ? 'x' : 'y'
    const leg2Axis: 'x' | 'y' = flipped ? (leg2AxisRaw === 'x' ? 'y' : 'x') : leg2AxisRaw
    const dir2 =
      leg2Axis === 'x'
        ? { x: -(Math.sign(cx2 - wpX) || 1), y: 0 }
        : { x: 0, y: -(Math.sign(cy2 - wpY) || 1) }
    const endPt = intersectRectBorder(cx2, cy2, dir2.x, dir2.y, halfW, halfH)

    const pts: Point2D[] = [startPt]
    if (leg1Axis === 'x') {
      pts.push({ x: wpX, y: startPt.y })
    } else {
      pts.push({ x: startPt.x, y: wpY })
    }
    pts.push({ x: wpX, y: wpY })
    if (leg2Axis === 'x') {
      pts.push({ x: wpX, y: endPt.y })
    } else {
      pts.push({ x: endPt.x, y: wpY })
    }
    pts.push(endPt)

    routes.set(edge.id, {
      edgeId: edge.id,
      d: buildFilletedPolyline(pts, 10),
      sx: startPt.x,
      sy: startPt.y,
      ex: endPt.x,
      ey: endPt.y,
      mx: wpX,
      my: wpY,
      isCustom: true,
    })
  }

  // 2. Shared trunks & auto-routed 2D edges
  for (const [dirKey, list] of groups.entries()) {
    if (list.length >= 2) {
      const sample = list[0]
      const unit = sample.axis === 'x' ? { x: sample.sign, y: 0 } : { x: 0, y: sample.sign }
      const startPt = intersectRectBorder(sample.cx1, sample.cy1, unit.x, unit.y, halfW, halfH)

      const minSpan = Math.min(
        ...list.map((it) => {
          const endPt = intersectRectBorder(it.cx2, it.cy2, -unit.x, -unit.y, halfW, halfH)
          return sample.axis === 'x'
            ? Math.abs(endPt.x - startPt.x)
            : Math.abs(endPt.y - startPt.y)
        }),
      )

      if (minSpan >= 44) {
        const trunkLen = Math.min(36, Math.max(20, minSpan * 0.35))
        const junction: Point2D = {
          x: startPt.x + unit.x * trunkLen,
          y: startPt.y + unit.y * trunkLen,
        }
        junctions.push({
          key: dirKey,
          x: junction.x,
          y: junction.y,
          edgeIds: list.map((l) => l.edge.id),
        })

        for (const item of list) {
          const endPt = intersectRectBorder(item.cx2, item.cy2, -unit.x, -unit.y, halfW, halfH)
          const pts: Point2D[] = [startPt, junction]
          if (item.axis === 'x' && Math.abs(endPt.y - junction.y) >= 4) {
            pts.push({ x: junction.x, y: endPt.y })
          } else if (item.axis === 'y' && Math.abs(endPt.x - junction.x) >= 4) {
            pts.push({ x: endPt.x, y: junction.y })
          }
          pts.push(endPt)

          const mid = getLongestSegmentMidpoint(pts.slice(1))
          routes.set(item.edge.id, {
            edgeId: item.edge.id,
            d: buildFilletedPolyline(pts, 10),
            points: pts,
            sx: startPt.x,
            sy: startPt.y,
            ex: endPt.x,
            ey: endPt.y,
            mx: mid.x,
            my: mid.y,
            junction,
          })
        }
        continue
      }
    }

    for (const item of list) {
      const laneOffset = item.hasReverse ? (item.edge.from > item.edge.to ? 10 : -10) : 0
      const altAxis: 'x' | 'y' = item.axis === 'x' ? 'y' : 'x'

      const primary = build2DOrthogonalRoute(
        item.cx1,
        item.cy1,
        item.cx2,
        item.cy2,
        halfW,
        halfH,
        item.axis,
        laneOffset,
      )
      const alt = build2DOrthogonalRoute(
        item.cx1,
        item.cy1,
        item.cx2,
        item.cy2,
        halfW,
        halfH,
        altAxis,
        laneOffset,
      )

      let chosen = primary
      if (item.edge.routeBend === 'flip') {
        chosen = alt
      } else {
        const obstacles = allBoxes.filter(
          (b) => b.id !== item.edge.from && b.id !== item.edge.to,
        )
        const hitsPrimary = countPolylineBoxHits(primary.points, obstacles)
        if (hitsPrimary > 0) {
          const hitsAlt = countPolylineBoxHits(alt.points, obstacles)
          if (hitsAlt < hitsPrimary) {
            chosen = alt
          }
        }
      }

      const mid = getLongestSegmentMidpoint(chosen.points)
      routes.set(item.edge.id, {
        edgeId: item.edge.id,
        d: buildFilletedPolyline(chosen.points, 10),
        points: chosen.points,
        sx: chosen.startPt.x,
        sy: chosen.startPt.y,
        ex: chosen.endPt.x,
        ey: chosen.endPt.y,
        mx: mid.x,
        my: mid.y,
        isCustom: item.edge.routeBend === 'flip',
      })
    }
  }

  return { routes, junctions }
}
