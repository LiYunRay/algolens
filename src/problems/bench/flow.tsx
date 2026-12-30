import algorithms from '../../algorithms/graph/flow'
import { flowSpec } from '../../core/directed'
import { indices, letter, type Edge, type Point } from '../../core/model'
import type { Study } from './model'
import { random } from './random'

// Keep the topology, edge order and both terminal budgets fixed within each
// trial. A closed pipe is a zero-capacity edge, including in the replay.
function sample(size: number, group: string, seed: number) {
  const next = random(seed)
  const demand = indices(size).map(() => 3 + Math.floor(next() * 7))
  const total = demand.reduce((sum, x) => sum + x, 0)
  const supply = [...demand]
  if (group === 'shifted') {
    // Each transfer moves some inlet capacity one station upstream.
    // The forward links can always compensate for all these transfers.
    for (let i = 1; i < size; i++) {
      const min = i === 1 ? 1 : 0
      const delta = min + Math.floor(next() * (demand[i] - min))
      supply[i] -= delta
      supply[i - 1] += delta
    }
  } else if (group === 'central' || group === 'single') {
    supply.fill(0)
    supply[0] = total
    if (group === 'single') {
      demand.fill(0)
      demand[0] = total
    }
  }
  const edges: Edge[] = []
  for (let i = 0; i < size; i++) {
    edges.push([0, i + 1, supply[i]], [i + 1, size + 1, demand[i]])
    if (i + 1 < size) edges.push([i + 1, i + 2, total])
  }
  return edges.map(([u, v, c]) => [letter(u), letter(v), c].join(' ')).join('\n')
}

const methods = [
  { id: 'edmonds-karp', name: 'Edmonds-Karp' },
  { id: 'dinic', name: 'Dinic' },
]
const solvers = methods.map(({ id }) => algorithms.find((a) => a.id === id)!)

export const flow: Study = {
  id: 'flow',
  short: '管网供水',
  title: '供水总量相同，哪种管网能少做几轮搜索？',
  context:
    '水从 A 流向水厂。保持管网和两端总容量不变，重新分配各站的进出水能力。数字是每分钟容量（吨），虚线表示关阀。',
  sizes: [2, 3, 4],
  groups: [
    { id: 'matched', label: '并行直送', hint: '每站的进水和出水容量相等，各自直通水厂。' },
    { id: 'shifted', label: '局部调水', hint: '部分进水容量移到上游站点，多余的水要经联络管送回下游。' },
    { id: 'central', label: '集中供水', hint: '水源只向 B 供水，其他站依次从上游接水。' },
    { id: 'single', label: '单路直送', hint: '水源和水厂都只接通 B，全量走同一条路。' },
  ],
  methods,
  metrics: [
    { label: 'BFS 轮数', description: '每次广度优先搜索计一轮，含最后确认汇点不可达的一轮。' },
    { label: '增广次数', description: '每沿一条路径成功推流计一次。Dinic 在同一轮搜索后可以多次增广。' },
  ],
  sample,
  measure(data) {
    const runs = solvers.map(
      (solver) =>
        solver.run({ data }).answer as {
          total: number
          rounds: number
          augmentations: number
        },
    )
    if (runs[0].total !== runs[1].total) throw Error('Inconsistent maximum flow')
    return {
      result: '最大流 ' + runs[0].total + ' 吨/分',
      costs: runs.map((r) => [r.rounds, r.augmentations]),
    }
  },
  discuss(group) {
    switch (group) {
      case 'matched':
        return '各条直送路径一样长。Dinic 一次分层就能走完，Edmonds-Karp 每送完一条路都要重新搜索。增加中转站，差距会怎样变？'
      case 'shifted':
        return '直送后仍有站点缺水。沿联络管绕行会增加路径长度，Dinic 需要重新分层。回放时看看哪些路径能共用一轮搜索。'
      case 'central':
        return '每多经过一个中转站，路径就长一条边。每轮只有一条最短增广路，Dinic 也要反复分层。与并行直送相比，增广次数变了吗？'
      default:
        return '一条路径就能送完全部水。两种算法仍需再搜索一次，确认没有剩余通路。试试增加中转站，关闭的管道会影响轮数吗？'
    }
  },
}

export function FlowPreview({ data }: { data: string }) {
  const { n, edges, goal } = flowSpec.parse({ data })
  const points: Point[] = [[24, 88]]
  for (let i = 0; i < n - 2; i++) points.push([180, 19 + (138 * i) / (n - 3)])
  points.push([336, 88])
  const summary = edges.map(([u, v, c]) => letter(u) + ' 到 ' + letter(v) + ' ' + c).join('，')
  return (
    <svg
      width="100%"
      viewBox="0 0 360 176"
      role="img"
      aria-label={'从水源 A 到水厂 ' + letter(goal) + ' 的管道容量（吨/分），' + summary}
      fontSize={14}
      fontWeight={600}
      textAnchor="middle"
    >
      {edges.map(([u, v, c], i) => {
        const [x, y] = points[u],
          [tx, ty] = points[v]
        const vertical = x === tx
        const color = !c
          ? 'var(--muted)'
          : vertical
            ? 'var(--body)'
            : u === 0
              ? 'var(--deep)'
              : 'var(--teal)'
        const angle = (Math.atan2(ty - y, tx - x) * 180) / Math.PI
        const end = Math.hypot(ty - y, tx - x) - 13
        const t = u === 0 ? 0.6 : 0.4
        const labelX = vertical ? x + 18 : x + (tx - x) * t
        const labelY = vertical ? (y + ty) / 2 : y + (ty - y) * t
        return (
          <g key={i}>
            <g transform={`translate(${x} ${y}) rotate(${angle})`}>
              <path
                d={`M12 0H${end - 6}`}
                stroke={color}
                strokeWidth={1.8}
                strokeDasharray={c ? undefined : '4 4'}
              />
              <path d="M0 0L-7 3.5V-3.5Z" transform={`translate(${end} 0)`} fill={color} />
            </g>
            <g transform={`translate(${labelX} ${labelY})`}>
              <rect
                x={-13}
                y={-10}
                width={26}
                height={20}
                rx={6}
                fill={!c || vertical ? 'var(--faint)' : u === 0 ? 'var(--soft)' : 'var(--mint)'}
              />
              <text y={5} fill={c ? color : 'var(--body)'}>
                {c}
              </text>
            </g>
          </g>
        )
      })}
      {points.map(([x, y], i) => {
        const color = i === 0 ? 'var(--deep)' : i === goal ? 'var(--teal)' : 'var(--body)'
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle r={11} fill="var(--panel)" stroke={color} strokeWidth={1.6} />
            <text y={5} fill={color}>
              {letter(i)}
            </text>
            {(i === 0 || i === goal) && (
              <text y={35} fill={color}>
                {i === 0 ? '水源' : '水厂'}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
