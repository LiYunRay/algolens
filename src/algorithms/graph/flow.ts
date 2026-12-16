import {
  defineAlgorithm,
  indices,
  letter,
  type FlowArc,
  type Graph,
  type Step,
  type Lesson,
} from '../../core/model'
import { vertices } from '../../core/graph'
import { flowSpec } from '../../core/directed'

const ek: Lesson = {
  id: 'edmonds-karp',
  category: 'graph',
  title: 'Edmonds-Karp 最大流',
  english: 'Edmonds–Karp · Maximum Flow',
  difficulty: '进阶',
  keywords: ['网络流', '最小割', '增广路', '残量网络', 'EK', 'Ford-Fulkerson'],
  time: 'O(VE²)',
  space: 'O(V + E)',
  summary:
    '在有向网络中，从源点向汇点输送尽可能多的流。每条边都有容量限制，中间顶点要满足流入等于流出。每轮用 BFS 在残量网络中找到边数最少的增广路。',
  insight:
    '正向残量等于容量减去已用流量，反向残量等于已用流量，允许撤回早先的分配。若汇点不可达，从已达集合走向外界的边都已饱和，反向没有流量。此时总流量等于这个割的容量，已经达到上界。',
  experiment:
    '使用默认图，观察第三次增广经过的 D → B。切换到残量图，看它能退回多少流量。删去 B → E 后再比较最大流。',
  quiz: {
    question: '一条容量为 7 的边已经流过 5 个单位。它产生的反向残量是多少？',
    choices: ['2', '5', '7'],
    correct: 1,
    why: '正向还能增加 2，反向最多可以退回原先送出的 5。两者分别对应增加流量和重新分配。',
  },
  code: `flow = zeros(E)
while true:
    level, prev = bfs(residual, s)
    if level[t] == ∞: break
    path = backtrack(prev, t)
    Δ = min_residual(path)
    augment(path, Δ)
S = reachable(residual, s)
return total_flow, cut(S)`,
}
const dinic: Lesson = {
  id: 'dinic',
  category: 'graph',
  title: 'Dinic 最大流',
  english: 'Dinic’s Algorithm · Maximum Flow',
  difficulty: '挑战',
  keywords: ['网络流', '最小割', '增广路', '残量网络', '阻塞流', '分层图', 'Dinitz'],
  time: 'O(V²E)',
  space: 'O(V + E)',
  summary:
    '先在残量网络中用 BFS 给顶点分层。只保留从第 k 层指向第 k + 1 层的可行边。随后反复用 DFS 推流，直到本轮分层图中再也找不到增广路。',
  insight:
    '同一轮里，推进的流只会减少向下一层的可用容量。新产生的反向边会回到上一层，本轮不能使用。因此每个点都能记住第一条还没排除的边。阻塞流完成后，下一轮到达汇点的最少边数一定增加，或汇点不可达。',
  experiment:
    '在默认图中记录每次增广时汇点的层数。保持数据不变，切换到 Edmonds-Karp，比较两者执行 BFS 的次数。',
  quiz: {
    question: '在同一轮分层图中，DFS 可以沿哪条边继续推进？',
    choices: ['从第 2 层走到第 1 层', '从第 2 层走到第 2 层', '从第 2 层走到第 3 层且残量为正'],
    correct: 2,
    why: '必须恰好向下一层前进，且残量大于零。这样不会在本轮分层图里绕圈。',
  },
  code: `flow = zeros(E)
while true:
    level = bfs(residual, s)
    if level[t] == ∞: break
    cursor = zeros(V)
    while path = dfs_level(s, t, cursor):
        Δ = min_residual(path)
        augment(path, Δ)
    # blocking flow complete
S = reachable(residual, s)
return total_flow, cut(S)`,
}
type Arc = FlowArc & { from: number; to: number }

// Each input edge has two independent residual arcs. This also works when a
// real edge in the opposite direction exists, without confusing the two flows.
function solve(g: Graph, blocking: boolean) {
  const { n, edges, start: s, goal: t } = g,
    steps: Step[] = []
  const adj = indices(n).map(() => [] as Arc[])
  const values = edges.map(() => 0)
  edges.forEach(([u, v], id) => {
    adj[u].push({ id, from: u, to: v, reverse: false })
    adj[v].push({ id, from: v, to: u, reverse: true })
  })
  const residual = (a: Arc) => (a.reverse ? values[a.id] : edges[a.id][2] - values[a.id])
  const levels = indices(n).map(() => -1)
  let total = 0,
    round = 0,
    augmentations = 0
  function record(
    line: number,
    title: string,
    note: string,
    path: Arc[] = [],
    amount?: number,
    cut?: number[],
  ) {
    const side = cut ? indices(n).filter((v) => levels[v] >= 0) : []
    steps.push({
      line,
      title,
      note,
      scene: {
        ...g,
        kind: 'graph',
        mode: 'flow',
        settled: side,
        links: indices(edges.length).filter((i) => values[i] > 0),
        flow: {
          values: [...values],
          levels: [...levels],
          total,
          round,
          amount,
          cut,
          path: path.map(({ id, reverse }) => ({ id, reverse })),
        },
      },
      table: [vertices(n), ['本轮层级', ...levels.map((x) => (x < 0 ? (round === 0 ? '–' : '∞') : x))]],
    })
  }
  record(
    1,
    '初始化零流',
    `从源点 【${letter(s)}】 到汇点 【${letter(t)}】。边上标注流量 / 容量，切换到残量图可查看还可使用的方向和额度。`,
  )
  function bfs() {
    const prev: (Arc | undefined)[] = Array(n)
    levels.fill(-1)
    levels[s] = 0
    const q = [s]
    for (let k = 0; k < q.length; k++) {
      const u = q[k]
      for (const a of adj[u]) {
        if (levels[a.to] !== -1 || residual(a) <= 0) continue
        levels[a.to] = levels[u] + 1
        prev[a.to] = a
        q.push(a.to)
      }
    }
    return prev
  }
  function augment(path: Arc[]) {
    const amount = Math.min(...path.map(residual)),
      order = [s, ...path.map((a) => a.to)].map(letter).join(' → ')
    const back = path.find((a) => a.reverse)
    const tip = back
      ? `${letter(back.from)} → ${letter(back.to)} 是反向边，最多可退回 ${residual(back)}。`
      : blocking
        ? '每一步都向下一层前进。'
        : 'BFS 找到了边数最少的一条可行路径。'
    record(blocking ? 6 : 5, `第 ${augmentations + 1} 条增广路`, `【${order}】。${tip}`, path)
    const bottleneck = path.find((a) => residual(a) === amount)!
    record(
      blocking ? 7 : 6,
      '确定瓶颈',
      `路径残量依次为 ${path.map(residual).join('、')}。${letter(bottleneck.from)} → ${letter(bottleneck.to)} 限制本次最多增广 【${amount}】。`,
      path,
      amount,
    )
    for (const a of path) values[a.id] += a.reverse ? -amount : amount
    total += amount
    augmentations++
    record(
      blocking ? 8 : 7,
      '更新流量与残量',
      `${back ? '沿反向边退回 ' + amount + '，重新分配已有流量。' : '沿路径各边增加 ' + amount + '。'}总流量变为 【${total}】。${blocking ? '继续在本轮分层图内搜索。' : '重新进行 BFS。'}`,
    )
  }
  for (;;) {
    round++
    const prev = bfs()
    if (levels[t] === -1) {
      record(
        4,
        '汇点不可达',
        `第 ${round} 次 BFS 无法到达 【${letter(t)}】。剩余容量不足以构成新的增广路。`,
      )
      break
    }
    record(
      3,
      `第 ${round} 轮 BFS 分层`,
      `只走残量为正的边。L 表示层级，汇点 ${letter(t)} 位于第 【${levels[t]}】 层。${blocking ? '接下来沿层数递增的边寻找阻塞流。' : '回溯这次搜索记录的前驱。'}`,
    )
    if (!blocking) {
      const path: Arc[] = []
      for (let v = t; v !== s;) {
        const arc = prev[v]!
        path.push(arc)
        v = arc.from
      }
      augment(path.reverse())
      continue
    }
    const cursor = indices(n).map(() => 0)
    const path: Arc[] = []
    function dfs(u: number): boolean {
      if (u === t) return true
      while (cursor[u] < adj[u].length) {
        const a = adj[u][cursor[u]]
        if (levels[a.to] === levels[u] + 1 && residual(a) > 0) {
          path.push(a)
          if (dfs(a.to)) return true
          path.pop()
        }
        cursor[u]++
      }
      return false
    }
    while (dfs(s)) {
      augment(path)
      path.length = 0
    }
    record(
      9,
      '本轮阻塞流完成',
      '所有沿本轮分层向前的路径都被阻断了。重新计算层级，新的反向边也可以参与搜索。',
    )
  }
  const side = indices(n).filter((v) => levels[v] >= 0)
  const cut = indices(edges.length).filter((i) => levels[edges[i][0]] >= 0 && levels[edges[i][1]] < 0)
  const capacity = cut.reduce((sum, i) => sum + edges[i][2], 0)
  record(
    blocking ? 10 : 8,
    '划分最小割',
    `源点一侧为 【${side.map(letter).join('、')}】。从这一侧指向另一侧的 ${cut.length} 条原边，容量和为 【${capacity}】。`,
    [],
    undefined,
    cut,
  )
  record(
    blocking ? 11 : 9,
    '最大流等于最小割',
    `共增广 ${augmentations} 次。可行流量和割容量都等于 【${total}】，已达到上界。`,
    [],
    undefined,
    cut,
  )
  return { steps, answer: { total, values, capacity, cut, side, augmentations, rounds: round } }
}
export default [
  defineAlgorithm(ek, flowSpec, (g) => solve(g, false)),
  defineAlgorithm(dinic, flowSpec, (g) => solve(g, true)),
]
