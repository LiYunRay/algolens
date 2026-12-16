import { defineAlgorithm, indices, letter, show, type Step } from '../../core/model'
import { vertices } from '../../core/graph'
import { signedSpec } from '../../core/directed'

export default defineAlgorithm(
  {
    id: 'spfa',
    category: 'graph',
    title: 'SPFA 最短路径',
    english: 'Shortest Path Faster Algorithm',
    difficulty: '进阶',
    keywords: ['负权边', '负环', '队列优化 Bellman-Ford', '最短路'],
    time: 'O(VE)',
    space: 'O(V + E)',
    summary:
      '在有向图中求单源最短路。队列只保存距离变小、出边需要重新检查的顶点。允许负权边。若发现从起点可达的负环，就给出这个环并停止。',
    insight:
      '一次出队不会固定最短距离。只有当一条边的起点距离变小时，它才可能产生新的改进。队列清空时，所有可达边都不能再缩短距离。若某次严格改进的路径含有至少 V 条边，它已经重复经过顶点，重复段中必有负环。',
    experiment:
      '观察默认图中的 B。它第一次出队后，C → B 的负权边为什么又把它送回了队列？在自定义数据中试试“可达负环”，再把起点改为 D。',
    quiz: {
      question: 'B 的距离变短时，它已经在队列里了。此时应该怎样做？',
      choices: ['忽略新距离', '更新距离，保留原来的队列位置', '把 B 再插入一次'],
      correct: 1,
      why: '出队时使用最新距离即可。只有不在队列中的顶点才需要重新入队。',
    },
    code: `d, prev = [∞] * n, [null] * n
d[s], depth, q = 0, [0] * n, [s]
while q:
    u = q.pop_front()
    for u → v, w in out[u]:
        if d[u] + w >= d[v]: continue
        d[v], prev[v] = d[u] + w, u
        depth[v] = depth[u] + 1
        if depth[v] >= n: return cycle
        if v not in q: q.push(v)
return d, prev`,
  },
  signedSpec,
  (g) => {
    const { start, goal, edges, n } = g,
      steps: Step[] = []
    const adj = indices(n).map(() => [] as number[])
    edges.forEach(([u], id) => adj[u].push(id))
    const dist = indices(n).map(() => Infinity),
      prev = dist.map(() => -1)
    // The witness belongs to the distance when it was set, even if a predecessor later changes.
    type Walk = { edge: number; length: number; parent?: Walk }
    const walk: (Walk | undefined)[] = indices(n).map(() => undefined)
    function trace(v: number) {
      const ids: number[] = []
      for (let w = walk[v]; w; w = w.parent) ids.push(w.edge)
      return ids.reverse()
    }
    const queue = [start],
      inQueue = new Set(queue)
    dist[start] = 0
    function record(
      line: number,
      title: string,
      note: string,
      current?: number,
      focus?: number,
      path?: number[],
      cycle?: number[],
    ) {
      steps.push({
        line,
        title,
        note,
        scene: {
          ...g,
          kind: 'graph',
          mode: 'spfa',
          settled: [],
          current,
          focus,
          frontier: [...queue],
          distances: [...dist],
          links: path ?? prev.filter((id) => id >= 0),
          cycle,
        },
        table: [
          vertices(n),
          ['距离', ...dist.map(show)],
          ['前驱', ...prev.map((id) => (id < 0 ? '–' : letter(edges[id][0])))],
        ],
      })
    }
    record(
      2,
      '起点入队',
      `从 【${letter(start)}】 出发。箭头指向可走的方向，负数表示这条边能降低路径代价。`,
    )
    while (queue.length) {
      const u = queue.shift()!,
        a = letter(u)
      inQueue.delete(u)
      record(
        4,
        `${a} 出队`,
        `取出队首 【${a}】，用最新距离 ${dist[u]} 检查它的 ${adj[u].length} 条出边。`,
        u,
      )
      for (const id of adj[u]) {
        const [, v, w] = edges[id],
          b = letter(v),
          alt = dist[u] + w,
          old = dist[v]
        const value = `${dist[u]} + ${w < 0 ? '(' + w + ')' : w} = ${alt}`
        if (alt >= old) {
          record(6, `跳过 ${a} → ${b}`, `${value}，没有小于 ${b} 的当前距离 【${old}】。`, u, id)
          continue
        }
        const parent = walk[u]
        walk[v] = { edge: id, parent, length: (parent?.length ?? 0) + 1 }
        dist[v] = alt
        prev[v] = id
        record(
          7,
          `松弛 ${a} → ${b}`,
          `${value}。将 ${b} 的距离从 ${show(old)} 更新为 【${alt}】，前驱改为 ${a}。`,
          u,
          id,
        )
        if (walk[v]!.length >= n) {
          const ids = trace(v),
            route = [start, ...ids.map((i) => edges[i][1])]
          const end = route.findIndex((x, i) => route.indexOf(x) !== i)
          const begin = route.indexOf(route[end]),
            cycle = ids.slice(begin, end),
            nodes = route.slice(begin, end + 1)
          const weight = cycle.reduce((sum, i) => sum + edges[i][2], 0)
          record(
            9,
            '检测到可达负环',
            `改进路径含 ${n} 条边，出现重复顶点。环 【${nodes.map(letter).join(' → ')}】 权重和为 【${weight}】，每绕一圈距离都更小。`,
            undefined,
            undefined,
            [],
            cycle,
          )
          return { steps, answer: { negativeCycle: true, cycle: nodes, weight } }
        }
        const already = inQueue.has(v)
        if (!already) {
          inQueue.add(v)
          queue.push(v)
        }
        record(
          10,
          already ? `${b} 已在队列中` : `${b} 加入队尾`,
          already
            ? `不用重复入队。${b} 出队时会使用更新后的距离 【${alt}】。`
            : `【${b}】 的距离变小了，需要重新检查从它出发的边。`,
          u,
        )
      }
    }
    const path = trace(goal)
    const nodes = Number.isFinite(dist[goal]) ? [start, ...path.map((id) => edges[id][1])] : []
    record(
      11,
      nodes.length ? '得到最短路径' : '终点不可达',
      nodes.length
        ? `队列已空，最短路径为 【${nodes.map(letter).join(' → ')}】，距离是 【${dist[goal]}】。`
        : `队列已空。从 ${letter(start)} 无法沿箭头到达 ${letter(goal)}。`,
      undefined,
      undefined,
      path,
    )
    return { steps, answer: { negativeCycle: false, dist, path: nodes } }
  },
)
