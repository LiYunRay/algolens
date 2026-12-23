import { indices } from '../core/model'
import type { CuttingScene, MatrixScene, RodScene } from '../core/cutting'
import './cutting.css'

export function cuttingLegend(s: CuttingScene): Record<string, string> {
  return s.kind === 'rod'
    ? { hot: '当前选择', mark: '余段', done: '已确定' }
    : { hot: '当前区间', mark: '子问题', done: '已确定' }
}

export function CuttingView({ scene }: { scene: CuttingScene }) {
  return (
    <svg
      className="cutting-view"
      viewBox="0 0 760 352"
      role="img"
      aria-label={
        scene.kind === 'rod'
          ? '钢条分段、售价与各长度的最高收益'
          : '矩阵维数与区间代价表，行是起点，列是终点'
      }
    >
      {scene.kind === 'rod' ? <Rod scene={scene} /> : <Matrix scene={scene} />}
    </svg>
  )
}

type Tone = 'idle' | 'base' | 'take' | 'rest' | 'done'
function Cell({
  x,
  y,
  w,
  h,
  tone,
  value,
}: {
  x: number
  y: number
  w: number
  h: number
  tone: Tone
  value: number | string | null
}) {
  return (
    <g transform={`translate(${x} ${y})`} className={'cut-cell ' + tone}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={7} />
      <text
        className={
          String(value ?? '').length > 5 ? 'compact' : String(value ?? '').length === 5 ? 'medium' : ''
        }
      >
        {value ?? '·'}
      </text>
    </g>
  )
}

function Rod({ scene: s }: { scene: RodScene }) {
  const { prices: p, length: j, candidate: i, stage, best, first, pieces } = s
  const n = p.length - 1,
    unit = 700 / n
  const tracing = stage === 'trace',
    finished = stage === 'result'
  const comparing = stage === 'compare' || stage === 'settled'
  const parts: { start: number; length: number; tone: Tone }[] = []
  let used = 0
  function section(length: number, tone: Tone) {
    if (length > 0) parts.push({ start: used, length, tone })
    used += length
  }
  if (tracing || finished) {
    pieces.forEach((length, index) =>
      section(length, tracing && index === pieces.length - 1 ? 'take' : 'done'),
    )
    if (used < n) parts.push({ start: used, length: n - used, tone: 'rest' })
  } else if (i !== undefined) {
    section(i, 'take')
    section(j - i, 'rest')
  }
  const summary =
    comparing && i !== undefined
      ? `p[${i}] + r[${j - i}]  =  ${p[i]} + ${best[j - i]}  =  ${p[i] + best[j - i]!}`
      : tracing || finished
        ? pieces.map((k) => p[k]).join(' + ') + ' = ' + pieces.reduce((sum, k) => sum + p[k], 0)
        : `整根出售  p[${n}] = ${p[n]}`
  const pitch = Math.min(102, 635 / (n + 1)),
    left = 430 - (n * pitch) / 2
  const active = stage === 'start' ? 0 : j
  return (
    <g>
      <text x={30} y={18} className="left heading">
        {stage === 'start'
          ? '待售钢条'
          : finished
            ? '最优切法'
            : tracing
              ? '还原切法'
              : stage === 'settled'
                ? '最优首段'
                : '试切方案'}
      </text>
      <text x={730} y={18} className="right hint">
        {comparing ? `当前长度 ${j} / ${n}` : tracing ? `剩余长度 ${n - used}` : `总长度 ${n}`}
      </text>
      <rect
        x={30}
        y={42}
        width={700}
        height={48}
        rx={9}
        fill="var(--subtle)"
        stroke="var(--wire)"
        strokeDasharray={stage === 'start' ? undefined : '6 5'}
      />
      {parts.map(({ start, length, tone }) => (
        <g key={start} className={'cut-cell ' + tone}>
          <rect x={32 + start * unit} y={42} width={length * unit - 4} height={48} rx={9} />
          <text x={30 + (start + length / 2) * unit} y={64}>
            {length}
          </text>
        </g>
      ))}
      {indices(n + 1).map((t) => (
        <g key={t} transform={`translate(${30 + unit * t} 0)`}>
          <path d="M0 82V96" stroke="var(--idle)" strokeWidth={1.5} />
          {stage === 'start' && t > 0 && (
            <text x={-unit / 2} y={65} className="hint">
              {t}
            </text>
          )}
        </g>
      ))}
      {i !== undefined && i < j && (
        <g transform={`translate(${30 + (tracing ? used : i) * unit} 0)`}>
          <path d="M0 41V94" stroke="var(--amber)" strokeDasharray="4 4" strokeWidth={2.2} />
          <path d="M-7 31L0 41L7 31Z" fill="var(--amber)" />
        </g>
      )}
      <text x={380} y={121} className="formula">
        {summary}
      </text>
      {['长度', '售价 p', '收益 r', '首段'].map((label, row) => (
        <g key={label} transform={`translate(0 ${164 + row * 47})`}>
          <text x={left - pitch / 2 - 47} className="row-label">
            {label}
          </text>
          {indices(n + 1).map((t) => {
            const value = [t, t ? p[t] : '–', best[t], t ? first[t] : '–'][row]
            let tone: Tone = value === null ? 'idle' : row < 2 || (row === 3 && !t) ? 'base' : 'done'
            if (row === 1 && t === i) tone = 'take'
            if (row === 2 && i !== undefined && t === j - i) tone = 'rest'
            if (row !== 1 && t === active && stage !== 'start' && !finished) tone = 'take'
            if (finished && row === 1 && pieces.includes(t)) tone = 'done'
            return (
              <Cell key={t} x={left + t * pitch} y={0} w={pitch - 6} h={39} tone={tone} value={value} />
            )
          })}
        </g>
      ))}
    </g>
  )
}

function Matrix({ scene: s }: { scene: MatrixScene }) {
  const { dimensions: p, costs: m, i, j, k, stage, order } = s
  const n = p.length - 1,
    ids = indices(n).map((t) => t + 1)
  const matrixWidth = Math.min(134, 710 / n),
    start = 380 - (matrixWidth * n) / 2
  const pitch = Math.min(80, 423 / n),
    height = Math.min(48, 202 / n)
  const x = (t: number) => 263 + (t - (n + 1) / 2) * pitch
  const y = (t: number) => 198 + (t - (n + 1) / 2) * height
  const lines: [string, string | number][] = []
  const root = stage === 'start' || stage === 'result'
  if (k !== undefined) {
    const left = m[i][k]!,
      right = m[k + 1][j]!,
      combine = p[i - 1] * p[k] * p[j]
    lines.push(
      ['左链', left],
      ['右链', right],
      ['合并', combine],
      [stage === 'compare' ? '候选' : '合计', left + right + combine],
    )
  } else {
    lines.push(['矩阵数', n], ['行数', p[0]], ['列数', p[n]], ['最低代价', m[1][n] ?? '待求'])
  }
  const footer =
    order ||
    (k === undefined
      ? 'm[i, j]    从第 i 到第 j 个矩阵的最少乘法次数'
      : `合并成本   ${p[i - 1]} × ${p[k]} × ${p[j]}  =  ${p[i - 1] * p[k] * p[j]}`)
  return (
    <g>
      {ids.map((t) => {
        const active = t >= i && t <= j
        const tone = active ? (root ? 'done' : 'rest') : 'idle'
        return (
          <g
            key={t}
            className={'cut-cell ' + tone}
            transform={`translate(${start + (t - 0.5) * matrixWidth} 37)`}
          >
            <rect x={-matrixWidth / 2 + 7} y={-30} width={matrixWidth - 14} height={60} rx={9} />
            <text y={-12}>{'A' + t}</text>
            <text y={12} className="dim">
              {p[t - 1]} × {p[t]}
            </text>
          </g>
        )
      })}
      {k !== undefined && (
        <g transform={`translate(${start + k * matrixWidth} 0)`}>
          <path d="M0 5V72" stroke="var(--orange)" strokeWidth={3} strokeDasharray="5 3" />
          <path d="M-6 2L0 11L6 2Z" fill="var(--amber)" />
        </g>
      )}
      <text x={x(1) - pitch / 2 - 21} y={y(1) - height / 2 - 12} className="hint">
        i / j
      </text>
      {ids.map((t) => (
        <g key={t}>
          <text
            x={x(t)}
            y={y(1) - height / 2 - 12}
            className={t === j && !root ? 'focus-label' : 'hint'}
          >
            {t}
          </text>
          <text x={x(1) - pitch / 2 - 21} y={y(t)} className={t === i && !root ? 'focus-label' : 'hint'}>
            {t}
          </text>
          {ids
            .filter((u) => u >= t)
            .map((u) => {
              const focus = stage !== 'start' && t === i && u === j
              const child = k !== undefined && ((t === i && u === k) || (t === k + 1 && u === j))
              const tone = focus ? 'take' : child ? 'rest' : m[t][u] === null ? 'idle' : 'done'
              return (
                <Cell
                  key={u}
                  x={x(u)}
                  y={y(t)}
                  w={pitch - 4}
                  h={height - 4}
                  value={m[t][u]}
                  tone={tone}
                />
              )
            })}
        </g>
      ))}
      <g transform="translate(494 89)">
        <rect
          width={244}
          height={210}
          rx={12}
          fill="var(--panel)"
          stroke="var(--border)"
          strokeWidth={1.6}
        />
        <text x={122} y={23} className="heading">
          {k === undefined ? '最终矩阵' : `[${i}, ${j}]  ·  k = ${k}`}
        </text>
        {lines.map(([name, value], idx) => (
          <g key={name} transform={`translate(0 ${65 + idx * 39})`}>
            {idx === 3 && <path d="M16 -21H228" stroke="var(--border)" strokeWidth={1.8} />}
            <text x={18} className="left row-label">
              {name}
            </text>
            <text x={225} className={idx === 3 ? 'right formula' : 'right'}>
              {value}
            </text>
          </g>
        ))}
      </g>
      <text x={380} y={328} className={order ? 'formula' : 'heading'}>
        {footer}
      </text>
    </g>
  )
}
