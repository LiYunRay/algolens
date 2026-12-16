import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { letter, type PredicateScene, type Point } from '../core/model'

function viewport(points: Point[]) {
  const xs = points.map(([x]) => x),
    ys = points.map(([, y]) => y)
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys)
  const centerX = (xmax + xmin) / 2,
    centerY = (ymax + ymin) / 2
  const scale = Math.min(31, 576 / Math.max(1, xmax - xmin), 232 / Math.max(1, ymax - ymin))
  const ox = 380 - centerX * scale,
    oy = 167 + centerY * scale
  const project = ([x, y]: Point): Point => [ox + x * scale, oy - y * scale]
  const unproject = (x: number, y: number): Point => [
    Math.round((x - ox) / scale),
    Math.round((oy - y) / scale),
  ]
  const ticks = (a: number, b: number) => {
    const step = [1, 2, 5, 10, 20, 50, 100].find((v) => v * scale >= 38) ?? 100
    const values: number[] = []
    for (let v = Math.ceil(a / step) * step; v <= b; v += step) values.push(v)
    return values
  }
  return {
    project,
    unproject,
    xt: ticks((43 - ox) / scale, (717 - ox) / scale),
    yt: ticks((oy - 315) / scale, (oy - 19) / scale),
  }
}
const bound = (v: number) => Math.max(-100, Math.min(100, v))
type Gesture = { id: number; index: number; dx: number; dy: number; last: Point[]; moved: boolean }
const directions: Record<string, Point> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
}
export function PredicateView({
  scene: s,
  edit,
}: {
  scene: PredicateScene
  edit: (points: Point[], final: boolean) => void
}) {
  const svg = useRef<SVGSVGElement>(null)
  const gesture = useRef<Gesture | null>(null)
  // Keep the axes fixed throughout a drag, including the transition to the result step.
  const [view, setView] = useState(() => viewport(s.points))
  const coords = s.points.map(view.project)
  const segmented = s.mode === 'segments'
  function position(e: PointerEvent) {
    const matrix = svg.current!.getScreenCTM()
    return matrix ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()) : null
  }
  function start(e: PointerEvent<SVGGElement>, index: number) {
    if (gesture.current || e.button !== 0) return
    const pos = position(e)
    if (!pos) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = coords[index]
    gesture.current = {
      index,
      id: e.pointerId,
      dx: pos.x - x,
      dy: pos.y - y,
      last: s.points,
      moved: false,
    }
  }
  function move(e: PointerEvent) {
    const drag = gesture.current
    if (!drag || drag.id !== e.pointerId) return
    const pos = position(e)
    if (!pos) return
    const [x, y] = view.unproject(
      Math.max(48, Math.min(712, pos.x - drag.dx)),
      Math.max(24, Math.min(310, pos.y - drag.dy)),
    )
    const next: Point = [bound(x), bound(y)]
    if (drag.last[drag.index][0] === next[0] && drag.last[drag.index][1] === next[1]) return
    drag.last = drag.last.map((p, i) => (i === drag.index ? next : p))
    drag.moved = true
    edit(drag.last, false)
  }
  function finish(e: PointerEvent) {
    const drag = gesture.current
    if (!drag || drag.id !== e.pointerId) return
    if (e.type === 'pointerup') move(e)
    gesture.current = null
    if (drag.moved) edit(drag.last, true)
  }
  function nudge(e: KeyboardEvent<SVGGElement>, i: number) {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.blur()
      return
    }
    const direction = directions[e.key]
    if (!direction || e.altKey || e.ctrlKey || e.metaKey || gesture.current) return
    e.preventDefault()
    e.stopPropagation()
    const [x, y] = s.points[i],
      next: Point = [bound(x + direction[0]), bound(y + direction[1])]
    if (x === next[0] && y === next[1]) return
    const updated = s.points.map((p, k) => (i === k ? next : p))
    const [a, b] = view.project(next)
    if (a < 48 || a > 712 || b < 24 || b > 310) setView(viewport(updated))
    edit(updated, true)
  }
  function box(i: number, j: number) {
    const [a, b] = coords[i],
      [x, y] = coords[j]
    return (
      <rect
        x={Math.min(a, x) - 1}
        y={Math.min(b, y) - 1}
        width={Math.abs(x - a) + 2}
        height={Math.abs(y - b) + 2}
        rx={2}
        fill={i === 0 ? 'var(--purple)' : 'var(--green)'}
        fillOpacity=".055"
        stroke={i === 0 ? 'var(--purple)' : 'var(--green)'}
        strokeOpacity=".55"
        strokeDasharray="6 4"
      />
    )
  }
  function segment(a: Point, b: Point, color: string, width: number) {
    return (
      <line
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    )
  }
  const [a, b] = coords
  const hit = s.hit?.map(view.project) ?? []
  const labels: Point[] = []
  return (
    <svg
      ref={svg}
      className="predicate-view"
      viewBox="0 0 760 354"
      role="group"
      aria-label="平面坐标系，拖动圆点或聚焦后按方向键调整坐标"
      onPointerMove={move}
      onPointerUp={finish}
      onLostPointerCapture={finish}
      onPointerCancel={finish}
    >
      <g className="grid-labels">
        {view.xt.map((x) => {
          const left = view.project([x, 0])[0]
          return (
            <g key={x}>
              <path className={x === 0 ? 'origin-axis' : 'grid-line'} d={`M${left} 19V315`} />
              <text x={left} y={337}>
                {x}
              </text>
            </g>
          )
        })}
        {view.yt.map((y) => {
          const top = view.project([0, y])[1]
          return (
            <g key={y}>
              <path className={y === 0 ? 'origin-axis' : 'grid-line'} d={`M43 ${top}H717`} />
              <text x={21} y={top}>
                {y}
              </text>
            </g>
          )
        })}
        <text x={740} y={337}>
          x
        </text>
        <text x={21} y={5}>
          y
        </text>
      </g>
      {s.bounds && box(0, 1)}
      {s.bounds && segmented && box(2, 3)}
      {!segmented &&
        (a[0] !== b[0] || a[1] !== b[1]) &&
        (() => {
          const dx = b[0] - a[0],
            dy = b[1] - a[1]
          const edge = (sign: number): Point => {
            const rx = dx * sign,
              ry = dy * sign
            const k = Math.min(
              rx === 0 ? Infinity : ((rx > 0 ? 717 : 43) - a[0]) / rx,
              ry === 0 ? Infinity : ((ry > 0 ? 315 : 19) - a[1]) / ry,
            )
            return [a[0] + rx * k, a[1] + ry * k]
          }
          return (
            <g strokeDasharray="6 5" opacity=".6">
              {segment(edge(-1), edge(1), 'var(--purple)', 2)}
            </g>
          )
        })()}
      {s.triangle && (
        <polygon
          points={s.triangle.map((i) => coords[i].join(',')).join(' ')}
          fill="var(--orange)"
          fillOpacity=".13"
          stroke="var(--orange)"
          strokeWidth="2.5"
          strokeDasharray="6 5"
        />
      )}
      {segment(a, b, 'var(--purple)', 4.5)}
      {segmented && segment(coords[2], coords[3], 'var(--green)', 4.5)}
      {hit.length === 2 && segment(hit[0], hit[1], 'var(--orange)', 8)}
      {hit.map(([x, y], i) => (
        <g key={i} className="hit">
          <circle
            cx={x}
            cy={y}
            r={16}
            fill="var(--orange)"
            fillOpacity=".18"
            stroke="var(--orange)"
            strokeWidth={2}
          />
          <circle cx={x} cy={y} r={7.5} fill="var(--orange)" stroke="var(--panel)" strokeWidth={2} />
        </g>
      ))}
      {coords.map(([x, y], i) => {
        const color = i < 2 ? 'var(--purple)' : segmented ? 'var(--green)' : 'var(--orange)'
        const label = letter(i) + ' (' + s.points[i].join(', ') + ')'
        const [tx, ty] = [
          [0, -34],
          [0, 34],
          [88, -26],
          [-88, -26],
          [88, 26],
          [-88, 26],
          [0, -74],
          [0, 74],
          [96, 0],
          [-96, 0],
          [93, 67],
          [-93, 67],
          [93, -67],
          [-93, -67],
        ]
          .map(([dx, dy]): Point => [
            Math.max(102, Math.min(658, x + dx)),
            Math.max(19, Math.min(307, y + dy)),
          ])
          .find(
            ([l, t]) =>
              !labels.some(([a, b]) => Math.abs(a - l) < 148 && Math.abs(b - t) < 36) &&
              ![...coords, ...hit].some(([a, b]) => Math.abs(a - l) < 82 && Math.abs(b - t) < 29),
          ) ?? [x, Math.max(18, y - 31)]
        labels.push([tx, ty])
        const w = label.length * 8.2 + 14
        return (
          <g
            key={i}
            className="control-point"
            tabIndex={0}
            role="group"
            aria-label={'点 ' + label}
            onKeyDown={(e) => nudge(e, i)}
            onPointerDown={(e) => start(e, i)}
          >
            <title>{label} · 拖动或按方向键移动</title>
            <circle cx={x} cy={y} r={19} fill="transparent" />
            <circle
              className="handle"
              cx={x}
              cy={y}
              r={9.5}
              fill={color}
              stroke="var(--panel)"
              strokeWidth={3}
            />
            <g transform={`translate(${tx} ${ty})`}>
              <g className="point-tag">
                <rect
                  x={-w / 2}
                  y={-13}
                  width={w}
                  height={26}
                  rx={7}
                  fill="var(--panel)"
                  stroke={color}
                  strokeOpacity=".36"
                />
                <text
                  style={{ fill: i < 2 ? 'var(--deep)' : segmented ? 'var(--teal)' : 'var(--amber)' }}
                >
                  {label}
                </text>
              </g>
            </g>
          </g>
        )
      })}
    </svg>
  )
}
