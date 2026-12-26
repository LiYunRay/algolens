import { getAlgorithm } from '../core/catalog'
import { letter, type Edge, type GraphScene, type Values } from '../core/model'
import type { Problem, Strategy } from './model'

const mainCampus = [
  { x: 92, y: 194, name: '图书馆' },
  { x: 320, y: 72, name: '湖心岛' },
  { x: 548, y: 194, name: '体育馆' },
]
const viaTime = 2 + 3
const northCampus = [
  { x: 47, y: 132, name: '北门' },
  { x: 320, y: 72, name: '礼堂' },
  { x: 229, y: 208, name: '食堂' },
  { x: 411, y: 208, name: '宿舍' },
  { x: 593, y: 132, name: '操场' },
]
const northEdges: Edge[] = [
  [0, 1, 4],
  [1, 4, 4],
  [0, 2, 4],
  [2, 3, 4],
  [3, 4, 4],
]

// BFS records a discovery tree. Its visitation order can include stations off the route.
// Dijkstra's last frame already contains just the path edges, in travel order.
function tracePath(scene: GraphScene) {
  const { start, goal, edges, links } = scene
  const parent = new Map<number, number>()
  for (const id of links) {
    const [u, v] = edges[id]
    parent.set(u === start || parent.has(u) ? v : u, id)
  }
  const path = [goal]
  let time = 0
  for (let v = goal; v !== start;) {
    const id = parent.get(v)
    if (id === undefined || path.length >= scene.n) throw new Error('无法还原通勤路线')
    const [a, b, duration] = edges[id]
    time += duration
    v = a === v ? b : a
    path.unshift(v)
  }
  return { path, time }
}

function evaluate(id: 'bfs' | 'dijkstra', values: Values) {
  const { steps } = getAlgorithm(id).run(values)
  const last = steps.at(-1)!.scene
  if (last.kind !== 'graph') throw new Error('缺少路线图')
  const { path, time } = tracePath(last)
  // On a short direct ride C can be settled before B is even considered.
  const index = steps.findIndex(({ scene: s }) => {
    if (s.kind !== 'graph') return false
    const reachesGoal = s.focus !== undefined && s.edges[s.focus][1] === s.goal
    return id === 'bfs' ? reachesGoal : s.settled.includes(s.goal) || (s.current === 1 && reachesGoal)
  })
  if (index < 0) throw new Error('缺少选路步骤')
  const label = path.map(letter).join(' → ')
  const strategy: Strategy = {
    name: id === 'bfs' ? 'BFS' : 'Dijkstra',
    result: time + ' 分钟',
    detail: `${label} · ${path.length - 1} 段 · 中途 ${path.length - 2} 站`,
    replay: { id, values, index },
  }
  return { strategy, path, label, edges: last.edges }
}

function RouteMap({
  campus,
  edges,
  selected = null,
  active,
}: {
  campus: 'main' | 'north'
  edges: Edge[]
  selected?: 0 | 1 | null
  active?: ReturnType<typeof evaluate>
}) {
  const north = campus === 'north'
  const stations = north ? northCampus : mainCampus
  const width = north ? 100 : 116
  const ink = selected === 0 ? 'var(--deep)' : 'var(--teal)'
  const tint = selected === 0 ? 'var(--soft)' : 'var(--mint)'
  const description = edges
    .map(([u, v, duration]) => `${letter(u)} 至 ${letter(v)} ${duration} 分钟`)
    .join('，')
  return (
    <svg
      viewBox="0 0 640 284"
      role="img"
      aria-label={
        (north ? '北校区，从北门 A 到操场 E。' : '') +
        description +
        (active ? `。${active.strategy.name} 选中 ${active.label}` : '')
      }
      textAnchor="middle"
      fontWeight="650"
      fontSize="23"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      <g aria-hidden="true">
        {north ? (
          <g fill="var(--mint)" stroke="var(--green)" strokeWidth="2" strokeOpacity=".4">
            <rect x="234" y="114" width="172" height="62" rx="31" />
            <rect x="244" y="124" width="152" height="42" rx="21" />
            <path d="M320 124v42" />
            <circle cx="320" cy="145" r="12" />
          </g>
        ) : (
          <>
            <path
              d="M258 -4 Q270 25 240 56 T269 121 Q304 141 284 200 T273 288 H366 Q334 255 363 192 Q384 145 403 106 Q420 69 383 37 Q358 14 379 -4Z"
              fill="var(--mint)"
              opacity=".85"
            />
            <ellipse
              cx="320"
              cy="71"
              rx="61"
              ry="36"
              fill="var(--panel)"
              stroke="var(--green)"
              strokeOpacity=".4"
              strokeWidth="2"
            />
            <g fill="none" stroke="var(--green)" strokeWidth="3" strokeLinecap="round" opacity=".45">
              <path d="M301 143q8 -7 16 0t16 0t16 0M310 154q8 -7 16 0t16 0M291 243q8 -7 16 0t16 0t16 0M300 254q8 -7 16 0t16 0" />
            </g>
          </>
        )}
        <g
          fill="var(--faint)"
          stroke="var(--border)"
          strokeWidth="1.5"
          transform={north ? 'translate(80 -7) scale(.75)' : undefined}
        >
          <g transform="rotate(-16 89 65)">
            <rect x="28" y="31" width="73" height="35" rx="6" />
            <rect x="111" y="31" width="46" height="80" rx="6" />
            <rect x="28" y="76" width="73" height="35" rx="6" />
          </g>
          <g transform="rotate(18 548 75)">
            <rect x="488" y="37" width="53" height="72" rx="6" />
            <rect x="551" y="37" width="59" height="26" rx="6" />
            <rect x="551" y="73" width="59" height="36" rx="6" />
          </g>
        </g>
      </g>
      {edges.map(([u, v, minutes]) => {
        const a = stations[u],
          b = stations[v]
        const used = active?.path.some((p, i, path) => p === u && path[i + 1] === v)
        const color = used ? ink : 'var(--wire)'
        return (
          <g key={u + '-' + v}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={color}
              strokeWidth={used ? 9 : 6}
              strokeLinecap="round"
              strokeDasharray={active && !used ? '6 11' : undefined}
            />
            <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}>
              <rect
                width={width}
                height="44"
                x={-width / 2}
                y="-22"
                rx="22"
                fill="var(--panel)"
                stroke={color}
                strokeWidth="2.5"
              />
              <text y="8" fill={used ? ink : 'var(--ink)'}>
                {minutes} 分钟
              </text>
            </g>
          </g>
        )
      })}
      {stations.map(({ x, y, name }, i) => {
        const used = active?.path.includes(i)
        return (
          <g key={name} transform={`translate(${x} ${y})`}>
            <circle
              r="27"
              fill={used ? tint : 'var(--panel)'}
              stroke={used ? ink : 'var(--idle)'}
              strokeWidth="4"
            />
            <text y="9" fontSize="26" fill={used ? ink : 'var(--ink)'}>
              {letter(i)}
            </text>
            <text y={i === 1 ? -44 : 62} fill="var(--body)">
              {name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

const routes: Problem = {
  id: 'routes',
  title: '少走几站，就能更快到达吗？',
  short: '通勤选路',
  context:
    '从图书馆 A 坐校车去体育馆 C，可以直达，也可以经湖心岛 B。图上的数字是每段车程，两个方向相同。忽略等车时间，你想尽快到达。',
  explore: '依次切换清晨、午间和晚高峰。哪种算法改变了路线？为什么另一种始终选直达？',
  parameter: { label: 'A 到 C 直达时间', min: 1, max: 12, initial: 9, unit: '分钟' },
  presets: [
    { label: '清晨', value: 3 },
    { label: '午间', value: 5 },
    { label: '晚高峰', value: 9 },
  ],
  run(direct) {
    const values = { data: `A B 2\nB C 3\nA C ${direct}`, start: 0, goal: 2 }
    const bfs = evaluate('bfs', values)
    const shortest = evaluate('dijkstra', values)
    const winner = direct < viaTime ? '直达更快' : direct === viaTime ? '两条一样快' : '经 B 更快'
    const reason =
      direct < viaTime
        ? '直达车程更短，两者都选 A → C。'
        : direct === viaTime
          ? '两条路线都要 5 分钟。这里仅在更快时改路，所以保留直达。'
          : `经 B 只需 5 分钟，比直达省了 ${direct - viaTime} 分钟。`
    return {
      prediction: {
        prompt: '按现在的车程，从 A 到 C 怎么走最快？',
        choices: [
          {
            label: '直达更快',
            feedback: `直达只走一段，耗时 ${direct} 分钟。经 B 要 5 分钟，所以${winner}。`,
          },
          {
            label: '经 B 更快',
            feedback: `经 B 要把两段相加，2 + 3 = 5 分钟。直达需要 ${direct} 分钟，${winner}。`,
          },
          {
            label: '两条一样快',
            feedback: `经 B 固定用时 2 + 3 = 5 分钟。${direct === viaTime ? '直达也要 5 分钟，少停一站并没有节省时间。' : `直达要 ${direct} 分钟，两条路线相差 ${Math.abs(direct - viaTime)} 分钟。`}`,
          },
        ],
        correct: direct < viaTime ? 0 : direct === viaTime ? 2 : 1,
      },
      strategies: [bfs.strategy, shortest.strategy],
      insight: `BFS 按段数分层，选直达。Dijkstra 比较总用时。${reason}各段车程不同，BFS 未必最快。Dijkstra 要求边权非负。`,
      diagram: (selected) => (
        <RouteMap
          campus="main"
          edges={bfs.edges}
          selected={selected}
          active={selected === null ? undefined : [bfs, shortest][selected]}
        />
      ),
    }
  },
  transfer: {
    diagram: () => <RouteMap campus="north" edges={northEdges} />,
    prompt:
      '在北校区，从北门 A 到操场 E，每段车程都是 4 分钟，仍忽略等车时间。只用 BFS 能保证找到最快路线吗？',
    choices: [
      {
        label: '能，每少走一段就少用 4 分钟',
        feedback: '总车程等于路段数乘以 4。BFS 找到的最少路段路线也就用时最短。',
      },
      {
        label: '不能，写了时间就必须用 Dijkstra',
        feedback: '每段时间相同，比较总时间等价于比较路段数。BFS 也能找到最快路线。',
      },
      {
        label: '只有起点和终点之间能直达才行',
        feedback: '即使要经过中间站，BFS 也能逐层找到最少路段路线。每段等时就足够了。',
      },
    ],
    correct: 0,
  },
}
export default routes
