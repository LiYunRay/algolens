import { defineAlgorithm, indices, letter, type Step } from '../../core/model'
import { graphSpec, vertices } from '../../core/graph'

export default defineAlgorithm(
  {
    id: 'kruskal',
    category: 'graph',
    title: 'Kruskal 最小生成树',
    english: 'Kruskal’s Algorithm',
    difficulty: '进阶',
    time: 'O(E log E + V)',
    space: 'O(V + E)',
    summary:
      '给一组城市铺路，要让所有城市连通，同时使总造价最小。按边权从小到大考虑，用并查集判断两端是否已连通。',
    insight:
      '把当前的连通分量看作岛屿。连接一座岛和外界的最便宜的边一定可以出现在某棵最小生成树里。若另一棵最优树没有它，加入它后可以从环里换掉一条不更便宜的跨岛边。',
    experiment: '把所有边权设为 1。改变边的输入顺序，比较得到的树和总权重。',
    quiz: {
      question: '一条边两端的顶点已经属于同一个集合，为什么跳过它？',
      choices: ['它一定最重', '它会引入一个环', '它的权重为零'],
      correct: 1,
      why: '同一个集合内已经存在连接两点的路径，再加边会形成环，连通分量的数量也不会减少。',
    },
    code: `edges.sort(by=weight)
sets = UnionFind(n)
tree = []
for u, v, w in edges:
    if find(u) == find(v):
        continue
    union(u, v)
    tree.append((u, v, w))
    if len(tree) == n - 1: break
return tree`,
  },
  graphSpec,
  (g) => {
    const steps: Step[] = [],
      p = indices(g.n),
      size = p.map(() => 1),
      links: number[] = []
    const find = (i: number): number => (p[i] === i ? i : (p[i] = find(p[i])))
    let weight = 0
    function add(line: number, title: string, note: string, focus?: number) {
      steps.push({
        line,
        title,
        note,
        scene: {
          ...g,
          kind: 'graph',
          mode: 'tree',
          settled: [...new Set(links.flatMap((i) => g.edges[i].slice(0, 2)))],
          links: [...links],
          focus,
        },
        table: [vertices(g.n), ['代表', ...indices(g.n).map((i) => letter(find(i)))]],
      })
    }
    const order = indices(g.edges.length).sort((a, b) => g.edges[a][2] - g.edges[b][2])
    add(
      1,
      '按权重排列所有边',
      `每个顶点自成一个集合。先按权重从小到大排序，最先检查的边是 【${letter(g.edges[order[0]][0])}–${letter(g.edges[order[0]][1])}】（权重 ${g.edges[order[0]][2]}）。`,
    )
    for (const id of order) {
      const [u, v, w] = g.edges[id],
        edge = letter(u) + '–' + letter(v)
      let a = find(u),
        b = find(v)
      add(
        5,
        `检查边 ${edge}`,
        `这条边的权重为 【${w}】。比较两端的集合代表 ${letter(a)} 和 ${letter(b)}。`,
        id,
      )
      if (a === b) {
        add(6, '跳过成环的边', `${edge} 两端已经连通。总权重仍为 ${weight}。`, id)
        continue
      }
      if (size[a] < size[b]) [a, b] = [b, a]
      p[b] = a
      size[a] += size[b]
      links.push(id)
      weight += w
      add(
        8,
        '合并连通分量',
        `选中边 【${edge}】，总权重变为 【${weight}】，还剩 ${g.n - links.length} 个连通分量。`,
      )
      if (links.length === g.n - 1) break
    }
    add(
      10,
      links.length === g.n - 1 ? '最小生成树构建完成' : '得到最小生成森林',
      `选取了 ${links.length} 条边，总权重为 【${weight}】。${links.length === g.n - 1 ? '所有顶点已连通。' : '原图不连通，无法得到一棵生成树。'}`,
    )
    return { steps, answer: weight }
  },
)
