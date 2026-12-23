import { interval, type SubarrayScene, type Result } from '../core/subarray'
import type { KeyboardEvent } from 'react'

export function subarrayLegend(s: SubarrayScene): Record<string, string> {
  return s.method === 'dp'
    ? { hot: '当前位置', mark: '结尾区间', done: '历史最优' }
    : { hot: '当前子问题', mark: '候选区间', done: '已返回' }
}

// Each jump target is a recorded step, never a recomputation.
function revisit(label: string, at: number | undefined, jump: (i: number) => void) {
  if (at === undefined) return {}
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    className: 'revisit',
    onClick: () => jump(at),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        jump(at)
      }
    },
  }
}
export function SubarrayView({ scene: s, jump }: { scene: SubarrayScene; jump: (i: number) => void }) {
  const dp = s.method === 'dp',
    n = s.values.length,
    width = Math.min(dp ? 616 : 696, n * 105),
    cell = width / n
  const x0 = (760 - width) / 2 + (dp ? 47 : 0)
  const center = (i: number) => x0 + (i + 0.5) * cell
  const span = (p: Result | undefined, i: number) => p && p.lo <= i && i <= p.hi
  const final = s.complete,
    best = s.best
  const colors = { ink: 'var(--ink)', muted: 'var(--muted)', green: 'var(--teal)', deep: 'var(--deep)' }
  const active = dp ? undefined : s.tree[s.active]
  const label = (name: string, y: number) => (
    <text x={x0 - 14} y={y} className="row-name">
      {name}
    </text>
  )
  return (
    <svg
      viewBox="0 0 760 356"
      role="group"
      aria-label={dp ? '逐项计算结尾和与历史最大和' : '最大子数组递归树'}
      className="interval-view"
    >
      {dp && label('输入', 54)}
      {s.values.map((v, i) => {
        const on = active ? active.lo <= i && i <= active.hi : i <= (s.cursor ?? 0)
        const tone = final
          ? span(best, i)
            ? 'purple'
            : 'base'
          : s.cursor === i
            ? 'orange'
            : span(s.current, i)
              ? 'green'
              : on
                ? 'base'
                : 'wait'
        return (
          <g key={i} transform={`translate(${center(i)},54)`} className={'tile ' + tone}>
            <text y="-37" className="index">
              {i}
            </text>
            <rect x={-cell / 2 + 3} width={cell - 6} y={-21} height="42" rx="8" />
            <text y={1}>{v}</text>
          </g>
        )
      })}
      {!dp && s.mid !== undefined && (
        <path
          d={`M${center(s.mid + 0.5)} 7v75`}
          stroke="var(--orange)"
          strokeWidth="2.4"
          strokeDasharray="5 4"
        />
      )}
      {best && (
        <path
          d={`M${center(best.lo) - cell / 2 + 5} 81 v6 h${(best.hi - best.lo + 1) * cell - 10} v-6`}
          fill="none"
          stroke="var(--purple)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {dp ? (
        <>
          {label('结尾和', 145)}
          {label('历史最优', 209)}
          {s.values.map((_, i) => {
            const rec = s.history[i]
            return (
              <g
                key={i}
                {...revisit('回看位置 ' + i, rec?.at, jump)}
                transform={`translate(${center(i)},0)`}
              >
                {[rec?.ending ?? (i === s.cursor ? s.current?.sum : undefined), rec?.best].map(
                  (num, j) => (
                    <g
                      key={j}
                      className={'tile ' + (num === undefined ? 'wait' : j ? 'best' : 'end')}
                      transform={`translate(0,${145 + j * 64})`}
                    >
                      <rect x={-cell / 2 + 3} y="-22" width={cell - 6} height="44" rx="8" />
                      <text
                        y="1"
                        style={{ fontSize: Math.abs(num ?? 0) >= 100 && cell < 60 ? 17 : undefined }}
                      >
                        {num ?? '·'}
                      </text>
                    </g>
                  ),
                )}
              </g>
            )
          })}
          <path d="M100 258H712" stroke="var(--border)" />
          <text x={390} y={294} style={{ fill: colors.deep, fontSize: 25, fontWeight: 680 }}>
            {best && `${final ? '最大和' : '当前最优'}  ${best.sum}    ·    区间 ${interval(best)}`}
          </text>
          <text x={390} y={334} className="tip">
            点击已填完的列，可回看该位置的决策
          </text>
        </>
      ) : (
        <g>
          {(() => {
            const levels = Math.max(...s.tree.map((t) => t.depth)),
              dy = levels ? Math.min(72, 186 / levels) : 0
            const cx = (i: number) => center((s.tree[i].lo + s.tree[i].hi) / 2)
            const cy = (i: number) => 118 + s.tree[i].depth * dy
            return (
              <>
                {s.tree.map(({ parent, openedAt }, i) =>
                  parent === undefined ? null : (
                    <path
                      key={i}
                      d={`M${cx(parent)} ${cy(parent)}L${cx(i)} ${cy(i)}`}
                      stroke={openedAt === undefined ? 'var(--border)' : 'var(--edge)'}
                      strokeWidth="2"
                      strokeDasharray={openedAt === undefined ? '5 4' : undefined}
                    />
                  ),
                )}
                {s.tree.map((b, i) => {
                  const tone =
                    i === s.active && !final
                      ? 'orange'
                      : b.answer
                        ? 'purple'
                        : b.openedAt !== undefined
                          ? 'best'
                          : 'wait'
                  const w = Math.min(b.lo === b.hi ? 56 : 86, cell * (b.hi - b.lo + 1) - 6)
                  const at = b.returnedAt ?? b.openedAt
                  return (
                    <g
                      key={i}
                      transform={`translate(${cx(i)},${cy(i)})`}
                      {...revisit('回看区间 ' + interval(b), at, jump)}
                    >
                      <title>
                        {interval(b)}
                        {b.answer ? ' · 最大和 ' + b.answer.sum : ''}
                      </title>
                      <g className={'tile ' + tone}>
                        <rect x={-w / 2} y="-16" width={w} height={32} rx="9" />
                        <text y="1" style={{ fontSize: b.answer ? 19 : 16 }}>
                          {b.answer?.sum ?? (b.lo === b.hi ? '·' : b.lo + '–' + b.hi)}
                        </text>
                      </g>
                    </g>
                  )
                })}
              </>
            )
          })()}
          <text x={380} y={342} className="tip">
            {final && best
              ? `最大和 ${best.sum}   ·   区间 ${interval(best)}   ·   点击节点可回看`
              : '节点显示区间范围，返回后显示最大和'}
          </text>
        </g>
      )}
    </svg>
  )
}
