import { indices, integer, letter, randomInt, type Edge, type Graph, type InputSpec } from './model'

export const graphSpec: InputSpec<Graph> = {
  label: '无向图的边与权重',
  hint: '每行填写两个顶点和权重，例如 A B 3。顶点用 A 至 H，权重为 0 至 99 的整数，可省略（默认 1）。中间缺少的字母视为孤立顶点。',
  sample: 'A B 2\nA C 5\nB C 1\nB D 4\nC D 2\nB E 7\nC F 6\nD E 1\nD F 3\nE F 1\nE G 5\nF G 2',
  random() {
    // Keep a spanning tree so the random instance is connected.
    const edges = ['AB', 'AC', 'BD', 'DE', 'CF', 'FG', 'EG', 'CD', 'BE', 'BC', 'EF', 'DF']
    return edges
      .filter((_, i) => i < 6 || Math.random() > 0.37)
      .map((s) => s[0] + ' ' + s[1] + ' ' + randomInt(1, 9))
      .join('\n')
  },
  parse({ data, start, goal }) {
    const edges: Edge[] = []
    let n = 0
    for (const line of data.trim().split(/\n+/)) {
      const [a, b, w = '1', ...rest] = line
        .toUpperCase()
        .trim()
        .split(/[\s,，]+/)
      if (!/^[A-H]$/.test(a) || !b || !/^[A-H]$/.test(b) || rest.length)
        throw new Error('每行输入一条边，例如 A B 3。顶点范围为 A 至 H。')
      const [u, v] = [a.charCodeAt(0) - 65, b.charCodeAt(0) - 65].sort((x, y) => x - y)
      if (u === v || edges.some((e) => e[0] === u && e[1] === v))
        throw new Error(`边 ${a}–${b} 重复或连接到了自身，请检查。`)
      edges.push([u, v, integer(w, 0, 99, '边权')])
      n = Math.max(n, v + 1)
    }
    if (edges.length > 16) throw new Error('为方便观察，请最多输入 16 条边。')
    const valid = (x?: number): x is number => Number.isInteger(x) && x! >= 0 && x! < n
    return { n, edges, start: valid(start) ? start : 0, goal: valid(goal) ? goal : n - 1 }
  },
}
export function adjacency(g: Graph) {
  const list = indices(g.n).map(() => [] as Edge[])
  g.edges.forEach(([u, v, w], id) => {
    list[u].push([v, w, id])
    list[v].push([u, w, id])
  })
  return list.map((edges) => edges.sort(([a], [b]) => a - b))
}
export const vertices = (n: number) => ['顶点', ...indices(n).map(letter)]
