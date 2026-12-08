import type { Point2D } from '@/features/system-design/canvas/lib/routing'

export interface LabelRect {
  left: number
  top: number
  right: number
  bottom: number
}

export function makeCenteredRect(
  cx: number,
  cy: number,
  width: number,
  height: number,
): LabelRect {
  return {
    left: cx - width / 2,
    top: cy - height / 2,
    right: cx + width / 2,
    bottom: cy + height / 2,
  }
}

export function rectsOverlap(a: LabelRect, b: LabelRect, padding = 4): boolean {
  return (
    a.left - padding < b.right &&
    a.right + padding > b.left &&
    a.top - padding < b.bottom &&
    a.bottom + padding > b.top
  )
}

export function rectOverlapArea(a: LabelRect, b: LabelRect, padding = 4): number {
  const ox = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left) + padding)
  const oy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + padding)
  return ox * oy
}

export function totalOverlapScore(
  rect: LabelRect,
  occupied: readonly LabelRect[],
  padding = 5,
): number {
  let score = 0
  for (let i = 0; i < occupied.length; i += 1) {
    if (rectsOverlap(rect, occupied[i], padding)) {
      score += rectOverlapArea(rect, occupied[i], padding) + 100
    }
  }
  return score
}

/**
 * Interpolates a point along a polyline by arc-length fraction `t` in [0, 1].
 */
export function samplePolylineAt(points: readonly Point2D[], t: number): Point2D {
  if (points.length === 0) return { x: 0, y: 0 }
  if (points.length === 1) return points[0]

  const clamped = Math.max(0, Math.min(1, t))
  const segLengths: number[] = []
  let totalLen = 0
  for (let i = 0; i < points.length - 1; i += 1) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y)
    segLengths.push(len)
    totalLen += len
  }

  if (totalLen <= 0.001) return points[0]

  const targetDist = clamped * totalLen
  let acc = 0
  for (let i = 0; i < segLengths.length; i += 1) {
    const segLen = segLengths[i]
    if (acc + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0.001 ? (targetDist - acc) / segLen : 0
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * localT,
        y: points[i].y + (points[i + 1].y - points[i].y) * localT,
      }
    }
    acc += segLen
  }

  return points[points.length - 1]
}

/**
 * Picks the first collision-free candidate center point (or the minimum-overlap fallback)
 * and optionally pushes its resulting centered rectangle into `occupied`.
 */
export function resolveFreeCenterPoint(
  candidates: readonly Point2D[],
  width: number,
  height: number,
  occupied: readonly LabelRect[],
  padding = 6,
): { point: Point2D; rect: LabelRect } {
  let bestPoint = candidates[0] ?? { x: 0, y: 0 }
  let bestRect = makeCenteredRect(bestPoint.x, bestPoint.y, width, height)
  let bestScore = Infinity

  for (let i = 0; i < candidates.length; i += 1) {
    const pt = candidates[i]
    const rect = makeCenteredRect(pt.x, pt.y, width, height)
    const score = totalOverlapScore(rect, occupied, padding)
    if (score === 0) {
      return { point: pt, rect }
    }
    if (score < bestScore) {
      bestScore = score
      bestPoint = pt
      bestRect = rect
    }
  }

  return { point: bestPoint, rect: bestRect }
}
