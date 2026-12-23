import type { OrderScene, InversionScene, SelectionScene } from '../core/order'
import './order.css'

export function orderLegend(s: OrderScene): Record<string, string> {
  if (s.kind === 'selection') return { hot: '枢轴', done: '已分组', mark: '保留组' }
  if (s.phase === 'split') return { done: '左半段', mark: '右半段', idle: '区间外' }
  if (s.phase === 'result' || s.phase === 'single') return { line: '元素去向', done: '有序序列' }
  return { hot: '选中项', mark: '被跨过', done: '已归并' }
}

type Tone = 'plain' | 'dim' | 'purple' | 'orange' | 'green'
function Cell({
  x,
  y,
  value,
  w,
  tone,
  emphasis = false,
}: {
  x: number
  y: number
  value: number
  w: number
  tone: Tone
  emphasis?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y})`} className={'order-cell ' + tone}>
      <rect x={-w / 2} y={-20} width={w} height={40} rx={8} strokeWidth={emphasis ? 3 : 1.5} />
      <text y={1}>{value}</text>
    </g>
  )
}

function Merging({ s }: { s: InversionScene }) {
  const split = s.phase === 'split',
    result = s.phase === 'result' || s.phase === 'single'
  const spacing = Math.min(78, 616 / s.values.length),
    width = spacing - 6
  const x = (i: number, divided: boolean) =>
    360 + (i - (s.values.length - 1) / 2) * spacing + (divided ? (i < s.mid ? -14 : 14) : 0)
  const inside = (i: number) => s.lo <= i && i < s.hi
  const positions = new Map(s.target.map((id, i) => [id, i]))
  const bottom = (id: number) => positions.get(id)!
  const crossed = new Set(s.crossed)
  // Keep the same green lines lit when counting turns into a write.
  // This is an annotation only: count each inversion on the previous step.
  if (s.picked !== undefined && s.crossed.length === 0) {
    const to = bottom(s.picked)
    for (const id of s.source.slice(0, s.source.indexOf(s.picked))) {
      if (bottom(id) > to) crossed.add(id)
    }
  }
  const accent = (id: number): Tone => (id === s.picked ? 'orange' : crossed.has(id) ? 'green' : 'plain')
  function tone(id: number, i: number, top: boolean): Tone {
    if (!inside(i)) return 'dim'
    if (split) return top ? 'plain' : i < s.mid ? 'purple' : 'green'
    if (result) return top ? 'plain' : 'purple'
    if (accent(id) !== 'plain') return accent(id)
    return bottom(id) < s.lo + s.written ? 'purple' : 'plain'
  }
  const label = split
    ? '当前区间 · 第 ' + (s.lo + 1) + ' 至 ' + s.hi + ' 项'
    : result
      ? '原始次序'
      : '两个有序半段'
  const caption = split
    ? '按中点拆分'
    : s.phase === 'single'
      ? '单项已经有序'
      : result
        ? '归并结果'
        : '已归并 ' + s.written + ' / ' + (s.hi - s.lo) + ' 项'
  const info = split
    ? '左 ' + (s.mid - s.lo) + ' 项  ·  右 ' + (s.hi - s.mid) + ' 项'
    : result
      ? '交叉线对数 = ' + s.count
      : '本次 +' + s.crossed.length
  // Draw the line for the chosen element last. Distinct input ids prevent
  // equal values from swapping places or appearing to cross on screen.
  const paths = s.source.map((id, i) => ({ id, i }))
  if (s.picked !== undefined) paths.push(...paths.splice(s.source.indexOf(s.picked), 1))
  return (
    <svg
      className="order-view"
      viewBox="0 0 720 330"
      role="img"
      aria-label={
        label +
        '，' +
        s.source.map((id) => s.values[id]).join('、') +
        '。累计逆序对 ' +
        s.count +
        '。' +
        info
      }
    >
      <text className="order-title" x={30} y={29}>
        {label}
      </text>
      <rect x={517} y={9} width={173} height={40} rx={12} fill="var(--soft)" />
      <text x={603} y={29} style={{ fill: 'var(--deep)' }}>
        逆序对 {s.count}
      </text>
      {paths.map(({ id, i }) => {
        const from = x(i, !split && !result),
          to = x(bottom(id), split)
        const strong = accent(id) !== 'plain'
        const stroke =
          accent(id) === 'orange'
            ? 'var(--orange)'
            : accent(id) === 'green'
              ? 'var(--green)'
              : result || (!split && bottom(id) < s.lo + s.written)
                ? 'var(--edge)'
                : 'var(--wire)'
        return (
          <path
            key={id}
            fill="none"
            stroke={stroke}
            opacity={inside(i) ? (strong ? 1 : 0.72) : 0.23}
            strokeWidth={strong ? 4.5 : 2.4}
            strokeDasharray={
              !result && !split && bottom(id) >= s.lo + s.written && !strong ? '6 6' : undefined
            }
            d={`M${from} 100 C${from} 137 ${to} 180 ${to} 220`}
          />
        )
      })}
      {[true, false].map((top) => (
        <g key={String(top)}>
          {(top ? s.source : s.target).map((id, i) => (
            <Cell
              key={id}
              x={x(i, top ? !split && !result : split)}
              y={top ? 81 : 239}
              value={s.values[id]}
              w={width}
              tone={tone(id, i, top)}
              emphasis={id === s.picked}
            />
          ))}
        </g>
      ))}
      {split && (
        <path
          d={`M${(x(s.mid - 1, false) + x(s.mid, false)) / 2} 180v84`}
          stroke="var(--idle)"
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      )}
      {!result && !split && (
        <path
          d={`M${(x(s.mid - 1, false) + x(s.mid, false)) / 2} 56v57`}
          stroke="var(--idle)"
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      )}
      <text x={30} y={300} className="order-title">
        {caption}
      </text>
      <text
        x={690}
        y={300}
        style={{ textAnchor: 'end', fill: s.crossed.length ? 'var(--amber)' : 'var(--deep)' }}
      >
        {info}
      </text>
    </svg>
  )
}

function Selecting({ s }: { s: SelectionScene }) {
  const step = Math.min(64, 660 / s.active.length)
  const slot = Math.min(48, 491 / s.active.length)
  const pv = s.values[s.pivot]
  const grouped = s.groups.flat()
  const decided = s.keep !== undefined
  const labels = ['<', '=', '>']
  const range = (offset: number, n: number) =>
    n === 0 ? '空' : n === 1 ? String(offset + 1) : `${offset + 1}–${offset + n}`
  return (
    <svg
      className="order-view"
      viewBox="0 0 720 340"
      role="img"
      aria-label={
        '第 ' +
        s.round +
        ' 轮，寻找当前序列第 ' +
        s.rank +
        ' 小，枢轴 ' +
        pv +
        '。各组元素数 ' +
        s.groups.map((g) => g.length).join('、')
      }
    >
      <text className="order-title" x={30} y={25}>
        第 {s.round} 轮 · 枢轴 {pv}
      </text>
      <text x={690} y={25} style={{ textAnchor: 'end', fill: 'var(--deep)' }}>
        目标第 {s.k} 小 · 本轮第 {s.rank} 小
      </text>
      {s.active.map((id, i) => (
        <Cell
          key={id}
          x={360 + (i - (s.active.length - 1) / 2) * step}
          y={75}
          value={s.values[id]}
          w={step - 6}
          tone={id === s.pivot ? 'orange' : grouped.includes(id) ? 'purple' : 'plain'}
          emphasis={s.examining === id}
        />
      ))}
      {s.examining !== undefined && (
        <path
          transform={`translate(${360 + (s.active.indexOf(s.examining) - (s.active.length - 1) / 2) * step} 99)`}
          d="M-7 9 L0 0 L7 9 Z"
          fill="var(--deep)"
        />
      )}
      <text x={72} y={126} className="order-heading">
        分组
      </text>
      <text x={345} y={126} className="order-heading">
        {decided
          ? s.keep === 1
            ? '命中等于组'
            : s.keep === 0
              ? '保留小于组'
              : '保留大于组'
          : '已分组 ' + grouped.length + ' / ' + s.active.length}
      </text>
      <text x={638} y={126} className="order-heading">
        {decided ? '当前排名' : '数量'}
      </text>
      {s.groups.map((g, j) => {
        const chosen = s.keep === j
        const offset = s.groups.slice(0, j).flat().length
        return (
          <g key={j} transform={`translate(0 ${168 + 65 * j})`}>
            <rect
              x={23}
              y={-28}
              width={674}
              height={56}
              rx={12}
              fill={chosen ? 'var(--mint)' : 'var(--subtle)'}
              stroke={chosen ? 'var(--green)' : 'var(--border)'}
              strokeWidth={chosen ? 2 : 1}
            />
            <text x={71} style={{ fill: chosen ? 'var(--teal)' : 'var(--body)' }}>
              {labels[j]} {pv}
            </text>
            {g.map((id, i) => (
              <Cell
                key={id}
                x={110 + (i + 0.5) * slot}
                y={0}
                value={s.values[id]}
                w={slot - 3}
                tone={chosen ? 'green' : decided ? 'dim' : id === s.pivot ? 'orange' : 'purple'}
                emphasis={s.examining === id}
              />
            ))}
            <text x={644} style={{ fill: chosen ? 'var(--teal)' : 'var(--body)' }}>
              {decided ? range(offset, g.length) : g.length}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function OrderView({ scene }: { scene: OrderScene }) {
  return scene.kind === 'selection' ? <Selecting s={scene} /> : <Merging s={scene} />
}
