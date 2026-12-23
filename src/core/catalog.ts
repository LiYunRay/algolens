import type { Algorithm, Category } from './model'

export const repo = 'https://github.com/LiYunRay/algolens'
export const categories: { id: Category; name: string; intro: string; first: string }[] = [
  {
    id: 'sort',
    name: '排序算法',
    intro: '先追踪两个数的交换，再观察分治如何减少重复比较。',
    first: 'bubble-sort',
  },
  {
    id: 'dp',
    name: '动态规划',
    intro: '给子问题一个清晰的定义，沿着依赖关系填表、回溯。',
    first: 'knapsack',
  },
  {
    id: 'divide',
    name: '分治算法',
    intro: '把问题拆成更小的区间，看看哪些答案会跨过分界线。',
    first: 'max-subarray',
  },
  {
    id: 'fourier',
    name: '傅里叶变换',
    intro: '从复数加权求和出发，用蝶形运算复用计算结果。',
    first: 'fft',
  },
  {
    id: 'graph',
    name: '图论算法',
    intro: '从遍历到带负权的最短路，再比较两种最大流算法。',
    first: 'dijkstra',
  },
  {
    id: 'geometry',
    name: '计算几何',
    intro: '先判定共线和相交，再用转向关系构造凸包。',
    first: 'collinear',
  },
]
const modules = import.meta.glob<{ default: Algorithm | Algorithm[] }>('../algorithms/*/*.ts', {
  eager: true,
})
const source = new Map<string, string>()
const lessons = Object.entries(modules).flatMap(([file, m]) => {
  const list = Array.isArray(m.default) ? m.default : [m.default]
  for (const lesson of list) {
    if (source.has(lesson.id)) throw new Error('Duplicate algorithm: ' + lesson.id)
    source.set(lesson.id, file.replace('../', 'src/'))
  }
  return list
})
const order = [
  'bubble-sort',
  'selection-sort',
  'insertion-sort',
  'merge-sort',
  'quick-sort',
  'lis',
  'kadane',
  'rod-cutting',
  'lcs',
  'edit-distance',
  'knapsack',
  'matrix-chain',
  'max-subarray',
  'inversions',
  'quickselect',
  'closest-pair',
  'dft',
  'fft',
  'convolution',
  'bfs',
  'dfs',
  'dijkstra',
  'spfa',
  'kruskal',
  'edmonds-karp',
  'dinic',
  'collinear',
  'point-on-segment',
  'segment-intersection',
  'andrew',
  'jarvis',
]
const rank = (a: Algorithm) => (order.includes(a.id) ? order.indexOf(a.id) : order.length)
export const all = lessons.sort((a, b) => rank(a) - rank(b))
export const catalog = (id: Category) => all.filter((a) => a.category === id)
export const getAlgorithm = (id: string) =>
  all.find((a) => a.id === id) ?? all.find((a) => a.id === 'dijkstra')!
export const sourceUrl = (a: Algorithm) => repo + '/blob/main/' + source.get(a.id)
