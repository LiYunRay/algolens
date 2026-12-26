import algorithms from '../algorithms/graph/flow'
import { letter, type Edge, type Point } from '../core/model'
import type { Problem, Strategy } from './model'

// Keep the edge order fixed so both strategies start with A → B → D → F
// whenever that route is open. Later they may need the reverse arc D → B.
function network(x: number): Edge[] {
  return [
    [0, 1, x],
    [0, 2, 2],
    [1, 3, 3],
    [1, 4, 4],
    [2, 3, 3],
    [3, 5, 2],
    [4, 5, 3],
  ]
}

function solve(id: 'edmonds-karp' | 'dinic', edges: Edge[]) {
  const values = { data: edges.map(([u, v, c]) => [letter(u), letter(v), c].join(' ')).join('\n') }
  const { steps } = algorithms.find((a) => a.id === id)!.run(values)
  const end = steps.at(-1)!.scene
  if (end.kind !== 'graph' || !end.flow?.cut) throw Error('Missing final flow and cut')
  const flow = end.flow
  // Group augmentations by the actual search that found them. The last
  // search proves F is unreachable and never carries any additional flow.
  const additions: number[][] = Array.from({ length: flow.round }, () => [])
  let replayAt = 0
  steps.forEach(({ scene }, i) => {
    if (scene.kind !== 'graph' || !scene.flow?.amount) return
    additions[scene.flow.round - 1].push(scene.flow.amount)
    replayAt = i
  })
  const strategy: Strategy = {
    name: id === 'dinic' ? 'Dinic' : 'Edmonds-Karp',
    result: flow.total + ' 吨/分',
    detail:
      'BFS ' +
      flow.round +
      ' 轮（含末次失败） · ' +
      (id === 'dinic' ? '一轮可走多条路' : '每轮找一条路'),
    replay: { id, values, index: replayAt },
  }
  return { strategy, flow, additions }
}

const points: Point[] = [
  [52, 105],
  [220, 38],
  [220, 172],
  [420, 172],
  [420, 38],
  [588, 105],
]

function diagram(edges: Edge[], selected: 0 | 1 | null, runs: ReturnType<typeof solve>[]) {
  const run = selected === null ? undefined : runs[selected]
  const flow = run?.flow
  const color = selected === 1 ? 'var(--teal)' : 'var(--deep)'
  const tint = selected === 1 ? 'var(--mint)' : 'var(--soft)'
  // In this network the residual source side is either A or all but F.
  const sourceCut = flow?.cut?.includes(0)
  const cutX = sourceCut ? 90 : 550
  const summary = edges
    .map(([u, v, c], i) => letter(u) + ' 到 ' + letter(v) + ' ' + (flow ? flow.values[i] + '/' : '') + c)
    .join('，')
  const rounds = run?.additions
    .map((d, i) => '第' + (i + 1) + '轮 ' + (d.length ? '+' + d.join(' +') : '停止'))
    .join('　')
  return (
    <svg
      viewBox="0 0 640 284"
      role="img"
      fontSize={21}
      fontWeight={600}
      textAnchor="middle"
      aria-label={
        run
          ? run.strategy.name +
            ' 各管流量与容量，' +
            summary +
            (sourceCut ? '。水源出口是最小割。' : '。水厂入口是最小割。') +
            rounds
          : '从 A 到 F 的管道容量，' + summary
      }
    >
      {flow && (
        <path d={`M${cutX} 20V191`} stroke="var(--amber)" strokeDasharray="6 5" strokeWidth={3} />
      )}
      {edges.map(([u, v, c], i) => {
        const [x, y] = points[u],
          [tx, ty] = points[v]
        const angle = (Math.atan2(ty - y, tx - x) * 180) / Math.PI
        const length = Math.hypot(ty - y, tx - x) - 28
        const cut = flow?.cut?.includes(i)
        const active = flow ? flow.values[i] > 0 : i === 0
        const stroke = cut ? 'var(--amber)' : active ? color : 'var(--idle)'
        const w = flow ? 60 : 38
        return (
          <g key={i}>
            <g transform={`translate(${x} ${y}) rotate(${angle})`}>
              <path d={`M25 0H${length - 11}`} stroke={stroke} opacity={0.14} strokeWidth={10 + c} />
              <path
                d={`M25 0H${length - 11}`}
                stroke={stroke}
                strokeWidth={c ? 3 + 0.65 * c : 3}
                strokeDasharray={c ? undefined : '6 5'}
              />
              <path transform={`translate(${length} 0)`} d="M0 0L-15 8V-8Z" fill={stroke} />
            </g>
            <g transform={`translate(${(x + tx) / 2} ${(y + ty) / 2})`}>
              <rect
                x={-w / 2}
                width={w}
                y={-17}
                height={34}
                rx={10}
                stroke={stroke}
                strokeWidth={1.5}
                fill={cut ? 'var(--orange-bg)' : active ? tint : 'var(--panel)'}
              />
              <text y={7} fill={cut || active ? stroke : 'var(--body)'}>
                {flow ? flow.values[i] + '/' + c : c}
              </text>
            </g>
          </g>
        )
      })}
      {points.map(([x, y], i) => {
        const terminal = i === 0 || i === 5
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle
              r={24}
              fill={terminal ? tint : 'var(--panel)'}
              stroke={terminal ? color : 'var(--wire)'}
              strokeWidth={2.5}
            />
            <text y={8} fill={terminal ? color : 'var(--ink)'} fontSize={23}>
              {letter(i)}
            </text>
            {terminal && (
              <text y={53} fill="var(--body)" fontSize={19}>
                {i ? '水厂' : '水源'}
              </text>
            )}
          </g>
        )
      })}
      <text x={320} y={230} fill="var(--body)" fontSize={19} fontWeight={500}>
        {run ? '流量 / 容量　橙色竖线标出一个最小割' : '数字为每分钟容量，紫色管道 A → B 可以调节'}
      </text>
      <text x={320} y={267} fill={color}>
        {run ? rounds : '水从 A 流向 F，中转站不能蓄水'}
      </text>
    </svg>
  )
}

export default {
  id: 'pipes',
  title: '加宽一条管道，流量就会增加吗？',
  short: '管道扩容',
  context:
    '水源 A 通过单向管道给水厂 F 供水。中转站只能分流或合流，流入量必须等于流出量。只改变 A → B 的容量，预测每分钟最多能送多少吨水。',
  explore: '把容量从 3 调到 4。橙色割线移到了哪里？要再多送 1 吨水，还得扩建哪一端？',
  parameter: { label: 'A → B 容量', min: 0, max: 6, initial: 3, unit: '吨/分' },
  presets: [
    { label: '关闭上路', value: 0 },
    { label: '原有管径', value: 3 },
    { label: '加宽一档', value: 4 },
  ],
  run(x) {
    const edges = network(x)
    const ek = solve('edmonds-karp', edges),
      dinic = solve('dinic', edges)
    const total = ek.flow.total
    const answer = {
      label: total + ' 吨',
      feedback: `从 A 最多送出 ${x + 2} 吨，F 最多接收 5 吨。图上的分流恰好达到两者中较小的 ${total} 吨。`,
    }
    const upper = { label: x + ' 吨', feedback: '只算了 A → B。沿 A → C → D → F 还可以独立送 2 吨。' }
    const outlet = {
      label: '5 吨',
      feedback: `两条入厂管道合计能接收 5 吨，但 A 每分钟最多送出 ${x} + 2 = ${x + 2} 吨。`,
    }
    const lower = {
      label: '2 吨',
      feedback: 'D → F 可以送 2 吨。别忘了另一条入厂管道 E → F 也可以同时送 3 吨。',
    }
    const inlet = {
      label: x + 2 + ' 吨',
      feedback: `水源能送 ${x + 2} 吨，但进水厂必须经过 D → F 或 E → F，两条合计只能接收 5 吨。`,
    }
    const choices =
      x < 3 ? [answer, upper, outlet] : x === 3 ? [lower, upper, answer] : [inlet, answer, lower]
    return {
      prediction: {
        prompt: '水厂 F 每分钟最多能收到多少吨水？',
        choices,
        correct: choices.indexOf(answer),
      },
      strategies: [ek.strategy, dinic.strategy],
      diagram: (selected) => diagram(edges, selected, [ek, dinic]),
      insight: `水源最多发出 ${x + 2} 吨，水厂最多接收 5 吨。图中的流量达到了较小的割容量 ${total} 吨。A → B 超过 3 后，水厂入口成为瓶颈。Dinic 一轮分层可以找出多条增广路。`,
    }
  },
  transfer: {
    diagram: () => (
      <svg
        viewBox="0 0 640 284"
        role="img"
        aria-label="包裹运输。仓库每小时最多发 5 箱。两条独立线路通往同一个收货站，一号线从每小时 3 箱扩到 6 箱，二号线仍为每小时 3 箱。收货站不限量。"
        textAnchor="middle"
        fontSize={22}
        fontWeight={600}
        fill="var(--ink)"
      >
        {[true, false].map((expanded) => {
          const stroke = expanded ? 'var(--deep)' : 'var(--teal)'
          return (
            <g key={String(expanded)}>
              <g transform={expanded ? undefined : 'translate(0 284) scale(1 -1)'}>
                <path
                  d="M156 112 C189 112 174 54 218 54 H422 C466 54 451 112 472 112"
                  stroke={stroke}
                  strokeWidth={expanded ? 6 : 4}
                  fill="none"
                />
                <path d="M484 112 L467 102 V122Z" fill={stroke} />
              </g>
              <g transform={`translate(320 ${expanded ? 54 : 230})`}>
                <rect
                  x={-102}
                  y={-41}
                  width={204}
                  height={82}
                  rx={16}
                  fill={expanded ? 'var(--soft)' : 'var(--mint)'}
                  stroke={stroke}
                  strokeWidth={1.5}
                />
                <text y={-8} fill={stroke} fontSize={20}>
                  {expanded ? '一号线 · 扩容' : '二号线 · 不变'}
                </text>
                <text y={24} fontSize={25}>
                  {expanded ? '3 → 6 箱' : '3 箱'}
                </text>
              </g>
            </g>
          )
        })}
        <text x={320} y={150} fill="var(--body)" fontSize={20}>
          每小时运输能力
        </text>
        {[true, false].map((warehouse) => (
          <g key={String(warehouse)} transform={`translate(${warehouse ? 86 : 554} 142)`}>
            <rect
              x={-70}
              y={-79}
              width={140}
              height={158}
              rx={18}
              fill="var(--panel)"
              stroke="var(--wire)"
              strokeWidth={2}
            />
            <g stroke="var(--body)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
              {warehouse ? (
                <>
                  <path d="M-29 -39 L0 -57 L29 -39 V-9 H-29Z" fill="var(--soft)" />
                  <path d="M-16 -9 V-35 H16 V-9 Z M-16 -26 H16 M-16 -18 H16" fill="var(--panel)" />
                </>
              ) : (
                <>
                  <path d="M-26 -47 L0 -60 L26 -47 V-20 L0 -7 L-26 -20Z" fill="var(--mint)" />
                  <path d="M-26 -47 L0 -34 L26 -47 M0 -34 V-7 M-13 -53 L13 -41 V-32" fill="none" />
                </>
              )}
            </g>
            <text y={24}>{warehouse ? '发货仓库' : '收货站'}</text>
            <text y={56} fontSize={21} fill="var(--body)">
              {warehouse ? '最多发 5 箱' : '收货不限量'}
            </text>
          </g>
        ))}
      </svg>
    ),
    prompt:
      '换成包裹运输。仓库每小时最多发 5 箱，两条独立线路各能运 3 箱，收货站不限量。把其中一条线路扩到 6 箱，合计每小时最多送达几箱？',
    choices: [
      { label: '9 箱', feedback: '两条线路合起来能运 9 箱，仓库每小时只能发出 5 箱。' },
      { label: '5 箱', feedback: '两条线路分别运 3 箱和 2 箱就能达到仓库的发货上限。' },
      { label: '3 箱', feedback: '两条线路都能用，可以把其余 2 箱分到另一条线路。' },
    ],
    correct: 1,
  },
} satisfies Problem
