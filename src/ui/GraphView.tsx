import { useState, type PointerEvent } from 'react'
import { DirectedEdges } from './DirectedEdges'
import { indices, letter, type GraphScene, type Point } from '../core/model'

const layouts: Record<number, Point[]> = {
  1: [[380, 166]],
  2: [
    [220, 166],
    [540, 166],
  ],
  3: [
    [150, 250],
    [380, 62],
    [610, 250],
  ],
  4: [
    [112, 168],
    [380, 52],
    [380, 282],
    [648, 168],
  ],
  5: [
    [93, 167],
    [272, 51],
    [272, 281],
    [523, 167],
    [670, 280],
  ],
  6: [
    [76, 166],
    [256, 51],
    [256, 281],
    [504, 51],
    [504, 281],
    [684, 166],
  ],
  7: [
    [72, 166],
    [227, 50],
    [227, 282],
    [380, 166],
    [533, 50],
    [533, 282],
    [688, 166],
  ],
  8: [
    [61, 166],
    [203, 52],
    [203, 280],
    [380, 52],
    [380, 280],
    [557, 52],
    [557, 280],
    [699, 166],
  ],
}
function initialLayout(g: GraphScene) {
  // On a two-column network, align the two disjoint edges instead of
  // putting their capacity labels on top of a crossing.
  const pos = layouts[g.n]
  if (g.mode !== 'flow' || g.n !== 6) return pos
  const joins = (a: number, b: number) =>
    g.edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a))
  if (joins(1, 4) && joins(2, 3) && !(joins(1, 3) && joins(2, 4)))
    return [pos[0], pos[1], pos[2], pos[4], pos[3], pos[5]]
  return pos
}
function edgeShape(points: Point[], u: number, v: number, labels: Point[]) {
  const [x, y] = points[u],
    [tx, ty] = points[v]
  const len = Math.max(1, Math.hypot(tx - x, ty - y)),
    nx = (y - ty) / len,
    ny = (tx - x) / len
  const mx = (x + tx) / 2,
    my = (y + ty) / 2
  // Curve around intervening vertices when the user edits a graph.
  let bend = 0
  for (const [i, [a, b]] of points.entries()) {
    if (i === u || i === v) continue
    const along = ((a - x) * (tx - x) + (b - y) * (ty - y)) / (len * len)
    const off = (a - x) * nx + (b - y) * ny
    if (along > 0 && along < 1 && Math.abs(off) < 32)
      bend = (off < 0 ? 1 : -1) * Math.min(90, 48 / Math.max(0.5, 4 * along * (1 - along)))
  }
  if (my + ny * bend < 20 || my + ny * bend > 312) bend = -bend
  const cx = mx + 2 * nx * bend,
    cy = my + 2 * ny * bend
  let label: Point = [mx, my]
  for (const t of [0.5, 0.39, 0.61, 0.3, 0.7]) {
    const s = 1 - t
    label = [s * s * x + 2 * s * t * cx + t * t * tx, s * s * y + 2 * s * t * cy + t * t * ty]
    const [a, b] = label
    if (
      !labels.some(([l, m]) => Math.hypot(l - a, m - b) < 32) &&
      !points.some(([l, m]) => Math.hypot(l - a, m - b) < 41)
    )
      break
  }
  labels.push(label)
  return { path: `M ${x} ${y} Q ${cx} ${cy} ${tx} ${ty}`, label }
}
export function GraphView({ scene: g, residual = false }: { scene: GraphScene; residual?: boolean }) {
  const directed = g.mode === 'spfa' || g.mode === 'flow'
  const [moved, setMoved] = useState<Point[] | null>(null)
  const [drag, setDrag] = useState<number | null>(null)
  const points = moved?.length === g.n ? moved : initialLayout(g)
  function move(e: PointerEvent<SVGSVGElement>) {
    if (drag === null) return
    const mat = e.currentTarget.getScreenCTM()
    if (!mat) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(mat.inverse())
    const x = Math.min(722, Math.max(38, p.x)),
      y = Math.min(280, Math.max(52, p.y))
    if (!points.some(([l, m], i) => i !== drag && Math.hypot(l - x, m - y) < 68))
      setMoved(points.map((v, i) => (i === drag ? [x, y] : v)))
  }
  const labels: Point[] = []
  const edges = directed
    ? []
    : g.edges.map(([u, v, w], i) => ({
        ...edgeShape(points, u, v, labels),
        w,
        i,
        tone: g.focus === i ? 'hot' : g.links.includes(i) ? 'done' : 'base',
      }))
  return (
    <svg
      className="graph-view"
      viewBox="0 0 760 332"
      role="img"
      aria-label={`${directed ? (residual ? '残量网络' : '有向图') : '无向图'}，${g.n} 个顶点。拖动顶点可调整布局。`}
      onPointerMove={move}
      onLostPointerCapture={() => setDrag(null)}
      onPointerUp={() => setDrag(null)}
      onPointerCancel={() => setDrag(null)}
    >
      {directed && <DirectedEdges scene={g} points={points} residual={residual} />}
      {edges
        .sort((a, b) => Number(b.tone === 'base') - Number(a.tone === 'base'))
        .map(({ path, tone, i }) => (
          <path key={i} className={'edge ' + tone} d={path} />
        ))}
      {g.mode !== 'traversal' &&
        edges.map(({ w, i, label: [x, y], tone }) => (
          <g key={i} className={'weight ' + tone} transform={`translate(${x} ${y})`}>
            <rect x={w > 9 ? -16 : -12} y="-12" width={w > 9 ? 32 : 24} height="24" rx="9" />
            <text y="1">{w}</text>
          </g>
        ))}
      {indices(g.n).map((i) => {
        const [x, y] = points[i]
        const fixed = g.mode === 'route' && g.settled.includes(i)
        const tone = fixed
          ? 'done'
          : g.current === i ||
              (g.focus !== undefined && g.mode === 'tree' && g.edges[g.focus].slice(0, 2).includes(i))
            ? 'hot'
            : g.settled.includes(i)
              ? 'done'
              : g.frontier?.includes(i)
                ? 'mark'
                : 'base'
        const source = g.mode !== 'tree' && i === g.start
        const goal = (g.mode === 'route' || directed) && i === g.goal
        const marker =
          source && goal
            ? '起终点'
            : source
              ? g.flow
                ? '源点'
                : '起点'
              : goal
                ? g.flow
                  ? '汇点'
                  : '终点'
                : ''
        const markerY = y < 98 ? -Math.min(42, y - 13) : Math.min(42, 319 - y)
        const level = g.flow?.round && !g.flow.cut ? g.flow.levels[i] : undefined
        return (
          <g
            key={i}
            className={'vertex ' + tone}
            transform={`translate(${x} ${y})`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setDrag(i)
            }}
          >
            <title>
              {letter(i)}
              {g.distances
                ? ' · 距离 ' + (Number.isFinite(g.distances[i]) ? g.distances[i] : '∞')
                : ''}{' '}
              · 可拖动
            </title>
            {(tone === 'hot' || g.current === i) && <circle className="halo" r="33" />}
            <circle
              className={'node' + (source ? ' origin' : '') + (goal ? ' destination' : '')}
              r="24.5"
            />
            {marker && (
              <g
                className={'pin ' + (source ? 'start' : 'target')}
                transform={`translate(0 ${markerY})`}
              >
                <rect
                  x={marker.length === 3 ? -27 : -22}
                  width={marker.length === 3 ? 54 : 44}
                  y="-11"
                  height="23"
                  rx="7"
                />
                <text>{marker}</text>
              </g>
            )}
            <text y={level === undefined ? 1 : -7}>{letter(i)}</text>
            {level !== undefined && (
              <text className="level" y={11}>
                {level < 0 ? '∞' : 'L' + level}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
