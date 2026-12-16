import type { Point } from './model'

export const orientation = ([x, y]: Point, [u, v]: Point, [a, b]: Point) =>
  (u - x) * (b - y) - (v - y) * (a - x)
const within = (a: number, b: number, x: number) => Math.min(a, b) <= x && x <= Math.max(a, b)
export function inBox(a: Point, b: Point, c: Point) {
  return within(a[0], b[0], c[0]) && within(a[1], b[1], c[1])
}
export const onSegment = (a: Point, b: Point, c: Point) => orientation(a, b, c) === 0 && inBox(a, b, c)
export type Intersection = { type: 'cross' | 'touch' | 'overlap' | 'none'; points: Point[] }

// Coordinates are bounded integers. Use exact integer predicates to classify
// the result. Only the display coordinates of a proper crossing require division.
export function intersection(a: Point, b: Point, c: Point, d: Point): Intersection {
  const u = orientation(a, b, c),
    v = orientation(a, b, d),
    w = orientation(c, d, a),
    z = orientation(c, d, b)
  if (u * v < 0 && w * z < 0) {
    const t = w / (w - z)
    return { type: 'cross', points: [[a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]] }
  }
  const common = [a, b, c, d]
    .filter((p) => onSegment(a, b, p) && onSegment(c, d, p))
    .sort(([x, y], [u, v]) => x - u || y - v)
  if (!common.length) return { type: 'none', points: [] }
  const left = common[0],
    right = common.at(-1)!
  if (left[0] === right[0] && left[1] === right[1]) return { type: 'touch', points: [left] }
  return { type: 'overlap', points: [left, right] }
}
