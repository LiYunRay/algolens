import { integer, randomInt, type Edge, type Graph, type InputSpec, type Values } from './model'

// Each arc keeps its own id. In particular, B → A never overwrites A → B.
function directed({ data, start, goal }: Values, capacities: boolean): Graph {
  const edges: Edge[] = []
  let n = 0
  for (const row of data.trim().split(/\r?\n/)) {
    const [a, b, w, ...extra] = row
      .trim()
      .toUpperCase()
      .split(/[\s,，]+/)
    if (!a || !b || !w || extra.length || !(/^[A-H]$/.test(a) && /^[A-H]$/.test(b)))
      throw new Error('每行需要起点、终点和一个整数，例如 A B 3。顶点范围为 A 至 H。')
    const u = a.charCodeAt(0) - 65,
      v = b.charCodeAt(0) - 65
    if (capacities && u === v) throw new Error('流网络请移除自环。')
    if (edges.some(([x, y]) => x === u && y === v))
      throw new Error(`有重复的有向边 ${a} → ${b}，请合并后再输入。`)
    edges.push([u, v, integer(w, capacities ? 0 : -99, 99, capacities ? '容量' : '边权')])
    n = Math.max(n, u + 1, v + 1)
  }
  if (edges.length > 16) throw new Error('最多输入 16 条有向边。')
  const valid = (v?: number): v is number => Number.isInteger(v) && v! >= 0 && v! < n
  if (capacities && valid(start) && start === goal) throw new Error('源点和汇点必须不同。')
  const s = valid(start) ? start : 0
  let t = valid(goal) ? goal : n - 1
  if (capacities && t === s) t = s === n - 1 ? 0 : n - 1
  return { n, edges, start: s, goal: t }
}
function sampleEdges(capacity: boolean) {
  return ['AB', 'AC', 'BD', 'CE', 'DF', 'EF', 'BC', 'BE', 'DE']
    .filter((_, i) => i < 6 || Math.random() > 0.36)
    .map(([a, b]) => [a, b, randomInt(capacity ? 1 : -4, 9)].join(' '))
    .join('\n')
}
export const signedSpec: InputSpec<Graph> = {
  label: '有向边与权重',
  hint: '每行按出发点、到达点、边权的顺序填写。A B -2 表示 A → B 的权重为 −2。顶点 A 至 H，权重 −99 至 99，最多 16 条边。载入示例后从 A 出发，终点为最后一个顶点。',
  sample: 'A B 5\nA C 2\nB D 2\nC B -4\nC E 4\nD E -2\nD F 5\nE F 3',
  presets: [
    { label: '可达负环', data: 'A B 2\nB C -4\nC B 1\nC D 3' },
    { label: '不可达负环', data: 'A B 2\nC D -4\nD C 1\nB E 3' },
    { label: '终点不可达', data: 'A B -3\nB C 4\nD C 2' },
  ],
  random: () => sampleEdges(false),
  parse: (values) => directed(values, false),
}
export const flowSpec: InputSpec<Graph> = {
  label: '有向边与容量',
  hint: '每行填写出发点、到达点、容量。A B 5 只允许从 A 向 B 发送至多 5 个单位。顶点 A 至 H，容量 0 至 99，最多 16 条边。示例默认从 A 流向最后一个顶点。',
  sample: 'A B 3\nA C 2\nB D 2\nB E 2\nC D 2\nD F 2\nE F 2',
  presets: [
    { label: '单一瓶颈', data: 'A B 5\nA C 6\nB D 4\nC D 3\nD E 2' },
    { label: '双向容量', data: 'A B 4\nB A 2\nA C 1\nB C 2\nC B 1\nB D 1\nC D 5' },
    { label: '零容量阻断', data: 'A B 3\nB C 0\nC D 4' },
  ],
  random: () => sampleEdges(true),
  parse: (values) => directed(values, true),
}
