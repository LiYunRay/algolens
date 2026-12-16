import { defineAlgorithm, indices, letter, show, type Step } from '../../core/model'
import { adjacency, graphSpec, vertices } from '../../core/graph'

export default defineAlgorithm(
  {
    id: 'dijkstra',
    category: 'graph',
    title: 'Dijkstra 最短路径',
    english: 'Dijkstra’s Algorithm',
    difficulty: '进阶',
    time: 'O(V² + E)',
    space: 'O(V + E)',
    summary:
      '在边权非负的图中，从一个起点出发，求它到每个顶点的最短距离。这里用线性扫描选择距离最小的顶点。',
    insight:
      '想象一圈水波从起点扩散，边权就是穿过这条边所需的时间。一个尚未到达的点，无法让水波更早到达已经触及的点。这个结论依赖于每条边的耗时都非负。',
    experiment: '把 A–C 的权重从 5 改成 1。观察 C 的确定顺序如何变化，再看通往 G 的路径还会经过 B 吗？',
    quiz: {
      question: '为什么选出暂定距离最小的顶点后，就可以确定它的最短距离？',
      choices: ['因为它的邻居最少', '因为经过其他未确定顶点的路不会更短', '因为图一定没有环'],
      correct: 1,
      why: '通往未确定区域的第一步至少要付出当前最小的暂定距离。后续的非负边权只会让代价增加或保持不变。',
    },
    code: `dist = [∞] * n
dist[start] = 0
while unvisited:
    u = argmin(dist, unvisited)
    if dist[u] == ∞: break
    unvisited.remove(u)
    for v, w in neighbors(u):
        alt = dist[u] + w
        if alt < dist[v]:
            dist[v] = alt
            prev[v] = u
return dist, prev`,
  },
  graphSpec,
  (g) => {
    const { n, start, goal, edges } = g
    const steps: Step[] = []
    const adj = adjacency(g)
    const dist = indices(n).map(() => Infinity)
    const prev = indices(n).map(() => -1)
    const via = [...prev],
      settled: number[] = []
    const visited = new Set<number>()
    dist[start] = 0
    function add(
      line: number,
      title: string,
      note: string,
      current?: number,
      focus?: number,
      path?: number[],
    ) {
      steps.push({
        line,
        title,
        note,
        scene: {
          ...g,
          kind: 'graph',
          mode: 'route',
          settled: [...settled],
          current,
          focus,
          distances: [...dist],
          links: path ?? settled.map((v) => via[v]).filter((i) => i >= 0),
        },
        table: [
          vertices(n),
          ['距离', ...dist.map(show)],
          ['前驱', ...prev.map((p) => (p < 0 ? '–' : letter(p)))],
        ],
      })
    }
    add(2, '初始化距离', `起点 【${letter(start)}】 到自身的距离为 0。其他顶点暂时不可达，用 ∞ 表示。`)
    while (settled.length < n) {
      const u = indices(n)
        .filter((i) => !visited.has(i))
        .reduce((a, b) => (dist[a] <= dist[b] ? a : b))
      if (dist[u] === Infinity) {
        add(5, '停止搜索', '剩余顶点的距离均为 ∞，它们与起点不在同一连通分量。')
        break
      }
      const a = letter(u)
      add(
        4,
        '选择最近的顶点',
        `在未确定的顶点中，【${a}】 的暂定距离最小，为 【${dist[u]}】。接下来检查它的邻居。`,
        u,
        via[u] >= 0 ? via[u] : undefined,
      )
      settled.push(u)
      visited.add(u)
      add(
        6,
        `确定顶点 ${a} 的最短距离`,
        `从 【${letter(start)}】 到 【${a}】 的最短距离为 ${dist[u]}。由于边权非负，之后不会再找到更短的路。`,
        u,
      )
      for (const [v, w, id] of adj[u]) {
        if (visited.has(v)) continue
        const alt = dist[u] + w,
          b = letter(v),
          old = dist[v]
        if (alt < old) {
          dist[v] = alt
          prev[v] = u
          via[v] = id
          add(
            10,
            `更新顶点 ${b} 的距离`,
            `经由 【${a}】 到达 【${b}】 的距离为 ${dist[u]} + ${w} = 【${alt}】，比原来的 ${show(old)} 更短。将 ${b} 的前驱设为 ${a}。`,
            u,
            id,
          )
        } else {
          add(
            9,
            `保留顶点 ${b} 的距离`,
            `从 【${a}】 再走 ${w}，总代价为 ${alt}，没有小于 ${b} 的当前距离 ${old}。保留原路径。`,
            u,
            id,
          )
        }
      }
    }
    const path: number[] = []
    if (Number.isFinite(dist[goal])) for (let i = goal; i !== -1; i = prev[i]) path.unshift(i)
    const links = path.slice(1).map((v) => via[v])
    add(
      12,
      path.length ? '找到最短路径' : '终点不可达',
      path.length
        ? `沿前驱反向回溯，得到 【${path.map(letter).join(' → ')}】，总权重为 【${links.reduce((s, i) => s + edges[i][2], 0)}】。`
        : `从 ${letter(start)} 无法到达 ${letter(goal)}。可以编辑数据加入一条连接两个分量的边。`,
      undefined,
      undefined,
      links,
    )
    return { steps, answer: { dist, path } }
  },
)
