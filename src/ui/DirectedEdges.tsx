import { useId } from 'react'
import { letter, type Point, type GraphScene } from '../core/model'

type Tone = 'base' | 'done' | 'hot' | 'reverse' | 'alert'
type Stroke = { u: number; v: number; label: string; tone: Tone; id: number; reverse: boolean }
function strokes(s: GraphScene, residual: boolean) {
  const list: Stroke[] = []
  s.edges.forEach(([u, v, capacity], id) => {
    const f = s.flow
    if (!f) {
      const tone = s.cycle?.includes(id)
        ? 'alert'
        : s.focus === id
          ? 'hot'
          : s.links.includes(id)
            ? 'done'
            : 'base'
      list.push({ u, v, label: String(capacity), id, tone, reverse: false })
      return
    }
    const amount = f.values[id],
      active = f.path.find((arc) => arc.id === id)
    if (!residual || capacity > amount) {
      const tone = f.cut?.includes(id)
        ? 'alert'
        : active && !active.reverse
          ? 'hot'
          : !residual && amount > 0
            ? 'done'
            : 'base'
      list.push({
        u,
        v,
        label: residual ? String(capacity - amount) : amount + '/' + capacity,
        tone,
        id,
        reverse: false,
      })
    }
    // In the original view keep the real arc intact when the path cancels flow.
    if (amount > 0 && (residual || active?.reverse)) {
      list.push({
        u: v,
        v: u,
        label: residual ? String(amount) : f.amount === undefined ? '可退' + amount : '退' + f.amount,
        tone: active?.reverse ? 'hot' : 'reverse',
        id,
        reverse: true,
      })
    }
  })
  return list
}

function width(label: string) {
  return Math.max(32, label.length * 13 + (label.includes('退') ? 25 : 14))
}
function shape(points: Point[], arc: Stroke, arcs: Stroke[], labels: Point[]) {
  const { u, v } = arc,
    [x, y] = points[u],
    [tx, ty] = points[v]
  if (u === v) {
    const sign = y < 155 ? 1 : -1
    return {
      position: [x, y + sign * 93] as Point,
      path: `M ${x - 16} ${y} C ${x - 105} ${y + sign * 124}, ${x + 105} ${y + sign * 124}, ${x + 24} ${y + sign * 24}`,
    }
  }
  const length = Math.hypot(tx - x, ty - y),
    nx = (y - ty) / length,
    ny = (tx - x) / length
  const group = arcs.filter((a) => (a.u === u && a.v === v) || (a.u === v && a.v === u))
  const rank = group.indexOf(arc) - (group.length - 1) / 2
  const bend = rank * (u < v ? 1 : -1) * 46
  const mx = (x + tx) / 2,
    my = (y + ty) / 2
  // Route around other vertices, then choose the least obstructed label location.
  let best = bend,
    bestScore = Infinity
  const sample = (k: number, t: number): Point => [
    x + (tx - x) * t + 4 * t * (1 - t) * nx * k,
    y + (ty - y) * t + 4 * t * (1 - t) * ny * k,
  ]
  for (const amount of [0, 62, -62, 100, -100]) {
    const shift = group.length === 1 ? amount : Math.sign(bend || 1) * Math.abs(amount)
    const k = bend + shift
    let score = Math.abs(shift)
    for (const t of [0.18, 0.3, 0.4, 0.5, 0.6, 0.7, 0.82]) {
      const [a, b] = sample(k, t)
      if (a < 12 || a > 748 || b < 13 || b > 319) score += 120
      for (const [i, [px, py]] of points.entries())
        if (i !== u && i !== v && Math.hypot(a - px, b - py) < 36) score += 200
    }
    if (score < bestScore) {
      bestScore = score
      best = k
    }
  }
  const cx = mx + 2 * best * nx,
    cy = my + 2 * best * ny
  const half = width(arc.label) / 2
  let label: Point = sample(best, 0.5)
  for (const t of [0.5, 0.38, 0.62, 0.28, 0.72]) {
    const [a, b] = sample(best, t)
    if (a < half || a > 760 - half || b < 13 || b > 319) continue
    if (labels.some(([l, m]) => Math.abs(l - a) < half + 34 && Math.abs(m - b) < 34)) continue
    if (points.some(([l, m]) => Math.hypot(l - a, m - b) < half + 32)) continue
    label = [a, b]
    break
  }
  labels.push(label)
  // Shorten the quadratic precisely at the destination circle so arrows stay visible.
  let lo = 0,
    hi = 1
  for (let i = 0; i < 16; i++) {
    const t = (lo + hi) / 2,
      [a, b] = sample(best, t)
    if (Math.hypot(a - tx, b - ty) > 31) lo = t
    else hi = t
  }
  const [ex, ey] = sample(best, lo)
  return { path: `M ${x} ${y} Q ${x + (cx - x) * lo} ${y + (cy - y) * lo} ${ex} ${ey}`, position: label }
}
const order: Tone[] = ['base', 'reverse', 'done', 'hot', 'alert']
export function DirectedEdges({
  scene,
  points,
  residual,
}: {
  scene: GraphScene
  points: Point[]
  residual: boolean
}) {
  const prefix = useId().replace(/[^a-z0-9]/gi, '') + '-arrow-'
  const labels: Point[] = [],
    arcs = strokes(scene, residual)
  const curves = arcs
    .map((arc) => ({ ...arc, ...shape(points, arc, arcs, labels) }))
    .sort((a, b) => order.indexOf(a.tone) - order.indexOf(b.tone))
  return (
    <g className="directed">
      <defs>
        {order.map((t) => (
          <marker
            key={t}
            id={prefix + t}
            markerUnits="userSpaceOnUse"
            markerWidth="14"
            markerHeight="14"
            orient="auto"
            refX="12"
            refY="7"
          >
            <path className={'arrow ' + t} d="M 0 0 L 13 7 L 0 14 L 3 7 Z" />
          </marker>
        ))}
      </defs>
      {curves.map((c) => (
        <path
          key={c.id + '-' + c.reverse}
          className={'edge ' + c.tone + (c.reverse ? ' back' : '')}
          d={c.path}
          markerEnd={`url(#${prefix + c.tone})`}
        />
      ))}
      {curves.map(({ id, u, v, reverse, position: [x, y], label: content, tone }) => {
        const w = width(content)
        return (
          <g
            key={id + '-' + reverse}
            className={'weight ' + tone + (content.startsWith('-') ? ' negative' : '')}
            transform={`translate(${x} ${y})`}
          >
            <title>
              {letter(u)} → {letter(v)} ·{' '}
              {reverse ? '反向残量' : residual ? '正向残量' : scene.flow ? '流量 / 容量' : '边权'}{' '}
              {content}
            </title>
            <rect x={-w / 2} y={-15} width={w} height={30} rx={8} />
            <text y={1}>{content}</text>
          </g>
        )
      })}
    </g>
  )
}
