import type { EditScene } from '../core/edits'
import type { Point } from '../core/model'

export function EditView({ scene: s, jump }: { scene: EditScene; jump: (i: number) => void }) {
  const m = s.source.length,
    n = s.target.length,
    w = Math.min(67, 442 / (n + 2)),
    h = Math.min(57, 340 / (m + 2))
  const x0 = 236 - ((n + 1) * w) / 2,
    y0 = 176 - ((m + 1) * h) / 2
  const pos = ([i, j]: Point): Point => [x0 + (j + 1) * w, y0 + (i + 1) * h]
  const [u, v] = s.focus
  const same = (p: Point, i: number, j: number) => p[0] === i && p[1] === j
  const prefix = (a: string[], k: number) => a.slice(0, s.tracing ? a.length : k).join('') || '∅'
  const pairs = s.script
  return (
    <svg viewBox="0 0 760 354" className="edit-view" role="group" aria-label="编辑距离前缀表与字符对齐">
      {['∅', ...s.target].map((c, j) => (
        <text key={j} x={x0 + (j + 1) * w} y={y0} className={j === v ? 'axis-hot' : 'muted'}>
          {c}
        </text>
      ))}
      {['∅', ...s.source].map((c, i) => (
        <text key={i} x={x0} y={y0 + (i + 1) * h} className={i === u ? 'axis-hot' : 'muted'}>
          {c}
        </text>
      ))}
      {s.cells.map((row, i) =>
        row.map((val, j) => {
          const [x, y] = pos([i, j])
          const tone = same(s.focus, i, j)
            ? 'hot'
            : s.path.some((p) => same(p, i, j))
              ? 'path'
              : s.options.some((o) => same(o.source, i, j))
                ? 'mark'
                : val !== null
                  ? 'done'
                  : 'base'
          // One row-major transition is emitted per nonempty pair of prefixes.
          const at = i && j ? (i - 1) * n + j : 0
          const canJump = at > 0 && val !== null
          const action = !canJump
            ? {}
            : {
                role: 'button',
                tabIndex: 0,
                'aria-label': `回看前缀 ${i} 和 ${j}，距离 ${val}`,
                onClick: () => jump(at),
              }
          return (
            <g
              key={i + '-' + j}
              className={'dp-cell ' + tone + (canJump ? ' revisit' : '')}
              transform={`translate(${x},${y})`}
              {...action}
              onKeyDown={(e) => {
                if (canJump && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault()
                  e.stopPropagation()
                  jump(at)
                }
              }}
            >
              <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={h - 4} rx={6} />
              <text y={1}>{val ?? '·'}</text>
            </g>
          )
        }),
      )}
      <path d="M472 20V335" stroke="var(--border)" />
      <g transform="translate(614 0)">
        <text y={32} className="muted">
          {s.tracing ? '原串与目标串' : s.options.length ? '正在比较的前缀' : '原串与目标串'}
        </text>
        <text y={69} className="word">
          {prefix(s.source, s.options.length ? u : m)}
        </text>
        <text y={99} className="muted">
          ↓
        </text>
        <text y={129} className="word">
          {prefix(s.target, s.options.length ? v : n)}
        </text>
        {s.options.length > 0 ? (
          s.options.map((opt, k) => {
            const [a, b] = opt.source,
              base = s.cells[a][b]!,
              chosen =
                opt.cost === s.cells[u][v] && !s.options.slice(0, k).some((o) => o.cost === opt.cost)
            return (
              <g key={opt.op} transform={`translate(0,${194 + k * 50})`}>
                <rect
                  x="-119"
                  y="-21"
                  width="238"
                  height="42"
                  rx="10"
                  fill={chosen ? 'var(--mint)' : 'var(--subtle)'}
                  stroke={chosen ? 'var(--green)' : 'var(--border)'}
                />
                <text style={{ fill: chosen ? 'var(--teal)' : 'var(--body)' }}>
                  {['↖', '↑', '←'][k]} {opt.op}　{base} + {opt.cost - base} = {opt.cost}
                </text>
              </g>
            )
          })
        ) : s.tracing ? (
          <g>
            <text y="185" className="muted">
              字符对齐 · {pairs.filter((p) => p.op !== '保留').length} 次修改
            </text>
            {pairs.map((p, k) => {
              const pitch = Math.min(37, 254 / pairs.length),
                x = (k - (pairs.length - 1) / 2) * pitch
              return (
                <g key={k} transform={`translate(${x} 0)`}>
                  <rect
                    x={-pitch / 2 + 1}
                    y={212}
                    width={pitch - 2}
                    height={88}
                    rx="7"
                    fill={p.op === '保留' ? 'var(--subtle)' : 'var(--orange-bg)'}
                  />
                  {[p.from, p.to].map((c, l) => (
                    <text
                      key={l}
                      y={235 + l * 42}
                      style={{
                        fontSize: Math.min(pitch - 3, 22),
                        fill: p.op === '保留' ? 'var(--body)' : 'var(--amber)',
                      }}
                    >
                      {c || '∅'}
                    </text>
                  ))}
                </g>
              )
            })}
            {!pairs.length && (
              <text y="252" className="muted">
                尚未对齐字符
              </text>
            )}
            <text y={328} className="muted">
              ∅ 表示空位
            </text>
          </g>
        ) : (
          <>
            <text y={206}>↖　保留或替换</text>
            <text y={251}>↑　删除一个字</text>
            <text y={296}>←　插入一个字</text>
          </>
        )}
      </g>
    </svg>
  )
}
