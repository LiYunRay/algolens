import { letter, show, type Point } from '../core/model'
import type { Candidate, ClosestScene } from '../core/closest'
import './closest.css'

export function closestLegend(s: ClosestScene): Record<string, string> {
  const labels: Record<string, string> = { done: '本层点' }
  if (s.band) labels.mark = '带内点'
  if (s.mid !== undefined) labels.dash = '中线'
  if (s.best) labels.line = '最短'
  if (s.pruned) labels.orangeLine = '纵坐标差'
  if (s.probe) labels.orangeLine = '比较中'
  return labels
}

const left = 54,
  right = 730,
  top = 49,
  bottom = 294
function projection(points: Point[]) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    ymin = Math.min(...ys),
    ymax = Math.max(...ys)
  // Equal units on each axis keep lengths and strip widths visually comparable.
  const scale = Math.min(55, 600 / (xmax - xmin || 1), 190 / (ymax - ymin || 1))
  const ox = (left + right - (xmax + xmin) * scale) / 2,
    oy = (top + bottom + (ymax + ymin) * scale) / 2
  const x = (v: number) => ox + v * scale,
    y = (v: number) => oy - v * scale
  const gap = [1, 2, 5, 10, 20, 50, 100].find((g) => g * scale >= 53) ?? 100
  const ticks = (from: number, to: number) => {
    const values: number[] = []
    for (let v = Math.ceil(from / gap) * gap; v <= to; v += gap) values.push(v)
    return values
  }
  const xt = ticks((left - ox) / scale, (right - ox) / scale),
    yt = ticks((oy - bottom) / scale, (oy - top) / scale)
  return { x, y, xt, yt, pos: points.map(([a, b]): Point => [x(a), y(b)]) }
}

function markers(pos: Point[]) {
  // A single label for coincident points keeps both input IDs visible.
  const groups = new Map<string, number[]>()
  pos.forEach((p, i) => {
    const key = p.join(',')
    groups.set(key, [...(groups.get(key) ?? []), i])
  })
  const placed: { a: number; b: number; w: number }[] = []
  return [...groups.values()].map((ids) => {
    const [x, y] = pos[ids[0]]
    const label = ids.length > 3 ? letter(ids[0]) + '+' + (ids.length - 1) : ids.map(letter).join('·')
    const w = label.length * 7 + 6
    let tx = x,
      ty = y - 25,
      best = Infinity
    for (const radius of [25, 42, 64, 86, 112, 138]) {
      for (const k of [0, 4, 2, 6, 1, 7, 3, 5]) {
        const a = x + Math.sin((k * Math.PI) / 4) * radius,
          b = y - Math.cos((k * Math.PI) / 4) * radius
        if (a - w < left || a + w > right || b < top + 11 || b > bottom - 11) continue
        const score =
          radius +
          placed.filter((p) => Math.abs(p.a - a) < p.w + w && Math.abs(p.b - b) < 24).length * 1000 +
          pos.filter(([u, v]) => Math.abs(u - a) < w + 9 && Math.abs(v - b) < 21).length * 1000
        if (score < best) {
          best = score
          tx = a
          ty = b
        }
      }
      if (best === radius) break
    }
    placed.push({ a: tx, b: ty, w })
    return { ids, label, x, y, tx, ty, best }
  })
}

export function ClosestView({ scene: s }: { scene: ClosestScene }) {
  const { points, order, mid, best, probe, band } = s
  const view = projection(points)
  const active = order.slice(s.lo, s.hi)
  const middle =
    mid === undefined ? undefined : view.x((points[order[mid - 1]][0] + points[order[mid]][0]) / 2)
  const from = band ? Math.max(left, view.x(band.x - band.radius)) : 0
  const to = band ? Math.min(right, view.x(band.x + band.radius)) : 0
  const pitch = Math.min(54, 630 / order.length),
    start = (760 - order.length * pitch + 80) / 2
  function line(pair: Candidate, color: string, dashed = false) {
    const [[x1, y1], [x2, y2]] = pair.ids.map((i) => view.pos[i])
    return pair.squared === 0 ? (
      <circle cx={x1} cy={y1} r={16} stroke={color} fill="none" strokeWidth={3.5} />
    ) : (
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={4}
        strokeDasharray={dashed ? '8 5' : undefined}
      />
    )
  }
  const bestText = best
    ? best.ids.map(letter).join('–') +
      '  ' +
      (Number.isInteger(Math.sqrt(best.squared)) ? '= ' : '≈ ') +
      show(Math.sqrt(best.squared))
    : '本层待求'
  const name = (i: number) => letter(i) + ' (' + points[i].join(', ') + ')'
  return (
    <svg
      className="closest-view"
      viewBox="0 0 760 380"
      role="img"
      aria-label={
        '平面最近点对，第 ' +
        s.depth +
        ' 层，当前点集 ' +
        active.map(name).join('、') +
        '。' +
        (probe ? '比较 ' + probe.ids.map(letter).join('、') + '。' : '') +
        '本层最优 ' +
        bestText
      }
    >
      <text x={136} y={20} className="metric">
        第 {s.depth} 层 · {active.length} 个点
      </text>
      <rect x={277} y={3} width={224} height={35} rx={11} fill="var(--soft)" />
      <text x={389} y={20} className="metric" style={{ fill: 'var(--deep)' }}>
        {bestText}
      </text>
      <text x={627} y={20} className="metric">
        共比较 {s.comparisons} 对
      </text>

      {view.xt.map((x) => (
        <g key={x}>
          <path
            d={`M${view.x(x)} ${top}V${bottom}`}
            stroke={x === 0 ? 'var(--wire)' : 'var(--border)'}
            strokeWidth={x === 0 ? 1.8 : 1}
          />
          <text className="tick muted" x={view.x(x)} y={311}>
            {x}
          </text>
        </g>
      ))}
      {view.yt.map((y) => (
        <g key={y}>
          <path
            d={`M${left} ${view.y(y)}H${right}`}
            stroke={y === 0 ? 'var(--wire)' : 'var(--border)'}
            strokeWidth={y === 0 ? 1.8 : 1}
          />
          <text className="tick muted" x={28} y={view.y(y)}>
            {y}
          </text>
        </g>
      ))}
      {band && (
        <g className="strip">
          <rect
            x={from}
            y={top}
            width={to - from}
            height={bottom - top}
            fill="var(--green)"
            fillOpacity={0.11}
          />
          {[from, to].map(
            (x, i) =>
              x > left &&
              x < right && (
                <path
                  key={i}
                  d={`M${x} ${top}V${bottom}`}
                  stroke="var(--green)"
                  strokeWidth={1.6}
                  strokeOpacity={0.65}
                />
              ),
          )}
        </g>
      )}
      {middle !== undefined && (
        <path
          d={`M${middle} ${top}V${bottom}`}
          stroke="var(--idle)"
          strokeWidth={2.5}
          strokeDasharray="7 5"
        />
      )}
      {s.pruned &&
        (() => {
          const [[x1, y1], [x2, y2]] = s.pruned.map((id) => view.pos[id])
          return (
            <g stroke="var(--orange)" fill="none">
              <path d={`M${x1} ${y1}H738M${x2} ${y2}H738`} strokeDasharray="6 5" strokeWidth={2} />
              <path d={`M728 ${y1}h20M738 ${y1}V${y2}M728 ${y2}h20`} strokeWidth={3} />
            </g>
          )
        })()}
      {best && line(best, 'var(--purple)')}
      {probe && line(probe, 'var(--orange)', true)}
      {markers(view.pos).map(({ ids, label, x, y, tx, ty, best: score }) => {
        const testing = ids.some((i) => probe?.ids.includes(i) || s.pruned?.includes(i))
        const shortest = ids.some((i) => best?.ids.includes(i))
        const within = ids.some((i) => band?.ids.includes(i))
        const included = ids.some((i) => active.includes(i))
        const color = testing
          ? 'var(--orange)'
          : shortest
            ? 'var(--purple)'
            : within
              ? 'var(--green)'
              : included
                ? 'var(--purple)'
                : 'var(--idle)'
        return (
          <g key={ids[0]} opacity={included ? 1 : 0.48}>
            <title>{ids.map(name).join('、')}</title>
            {score > 30 && (
              <line x1={x} y1={y} x2={tx} y2={ty} stroke={color} opacity={0.45} strokeWidth={1.5} />
            )}
            {(testing || shortest) && <circle cx={x} cy={y} r={16} fill={color} opacity={0.16} />}
            <circle
              cx={x}
              cy={y}
              r={testing || shortest ? 10 : 8.5}
              fill={color}
              stroke="var(--panel)"
              strokeWidth={2.5}
            />
            <text
              className="point-id"
              x={tx}
              y={ty}
              style={{
                fill: testing
                  ? 'var(--amber)'
                  : shortest
                    ? 'var(--deep)'
                    : within
                      ? 'var(--teal)'
                      : 'var(--body)',
              }}
            >
              {label}
            </text>
          </g>
        )
      })}
      <text x={start - 51} y={354} className="muted metric">
        x 顺序
      </text>
      {order.map((id, i) => {
        const selected = i >= s.lo && i < s.hi
        const color = probe?.ids.includes(id)
          ? 'var(--orange-bg)'
          : band?.ids.includes(id)
            ? 'var(--mint)'
            : selected
              ? 'var(--soft)'
              : 'var(--subtle)'
        return (
          <g key={id} transform={`translate(${start + (i + 0.5) * pitch} 354)`}>
            <title>{name(id)}</title>
            <rect
              x={-pitch / 2 + 5}
              width={pitch - 10}
              y={-17}
              height={34}
              rx={8}
              fill={color}
              stroke={best?.ids.includes(id) ? 'var(--purple)' : 'var(--border)'}
              strokeWidth={best?.ids.includes(id) ? 2 : 1}
            />
            <text
              className="metric"
              style={{
                fill: probe?.ids.includes(id)
                  ? 'var(--amber)'
                  : band?.ids.includes(id)
                    ? 'var(--teal)'
                    : selected
                      ? 'var(--deep)'
                      : 'var(--light)',
              }}
            >
              {letter(id)}
            </text>
          </g>
        )
      })}
      {mid !== undefined && (
        <path
          d={`M${start + mid * pitch} 332V376`}
          stroke="var(--idle)"
          strokeWidth={2.5}
          strokeDasharray="6 4"
        />
      )}
    </svg>
  )
}
