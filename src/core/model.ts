import type { CuttingScene } from './cutting'
import type { ClosestScene } from './closest'
import type { OrderScene } from './order'
import type { SubarrayScene } from './subarray'
import type { EditScene } from './edits'

// The player only needs a list of snapshots. Algorithms have no React or DOM dependencies.
export type Category = 'sort' | 'dp' | 'divide' | 'fourier' | 'graph' | 'geometry'
export type Tone = 'base' | 'done' | 'hot' | 'mark' | 'dim'
export type Edge = [number, number, number]
export type Point = [number, number]
export type Graph = { n: number; edges: Edge[]; start: number; goal: number }
export type FlowArc = { id: number; reverse: boolean }
export type FlowState = {
  values: number[]
  total: number
  round: number
  amount?: number
  path: FlowArc[]
  levels: number[]
  cut?: number[]
}
export type GraphScene = Graph & {
  kind: 'graph'
  mode: 'route' | 'traversal' | 'tree' | 'spfa' | 'flow'
  flow?: FlowState
  cycle?: number[]
  settled: number[]
  current?: number
  frontier?: number[]
  links: number[]
  focus?: number
  distances?: number[]
}
export type BarScene = {
  kind: 'bars'
  values: number[]
  colors: Tone[]
  scale: [number, number]
  tags?: string[]
  auxiliary?: (number | null)[]
}
export type GridScene = {
  kind: 'grid'
  rows: string[]
  cols: string[]
  cells: (number | null)[][]
  focus: Point
  refs: Point[]
  path?: Point[]
}
export type SignalScene = {
  kind: 'signal'
  signal: number[]
  bins: (number | null)[]
  index: number
  sample?: number
  components?: Point[]
  caption: string
}
export type NetworkScene = {
  kind: 'network'
  stages: (string | null)[][]
  level: number
  pair?: Point
  caption: string
}
export type GeometryScene = {
  kind: 'points'
  points: Point[]
  chains: number[][]
  probe: number[]
  focus?: number
  closed?: boolean
}
export type PredicateScene = {
  kind: 'predicate'
  mode: 'collinear' | 'on-segment' | 'segments'
  points: Point[]
  triangle?: [number, number, number]
  bounds?: boolean
  result?: string
  hit?: Point[]
}
export type Scene =
  | GraphScene
  | BarScene
  | GridScene
  | SignalScene
  | NetworkScene
  | GeometryScene
  | PredicateScene
  | CuttingScene
  | ClosestScene
  | OrderScene
  | SubarrayScene
  | EditScene
export interface Step {
  title: string
  note: string
  line: number // one-based pseudocode line
  scene: Scene
  table: (string | number)[][]
}
export type Trace = { steps: Step[]; answer: unknown }
export type Values = { data: string; start?: number; goal?: number }
export type InputSpec<T> = {
  label: string
  hint: string
  sample: string
  presets?: { label: string; data: string }[]
  random: () => string
  parse: (values: Values) => T
}
export interface Lesson {
  id: string
  category: Category
  title: string
  english: string
  keywords?: string[]
  alternative?: { id: string; label: string }
  difficulty: '入门' | '进阶' | '挑战'
  time: string
  space: string
  summary: string
  insight: string
  experiment: string
  quiz: { question: string; choices: string[]; correct: number; why: string }
  code: string
}
export type Algorithm = Lesson & {
  input: Omit<InputSpec<unknown>, 'parse'>
  run: (values: Values) => Trace
}

export function defineAlgorithm<T>(
  lesson: Lesson,
  spec: InputSpec<T>,
  trace: (data: T) => Trace,
): Algorithm {
  return { ...lesson, input: spec, run: (values) => trace(spec.parse(values)) }
}
export const indices = (n: number) => Array.from({ length: n }, (_, i) => i)
export const letter = (n: number) => String.fromCharCode(65 + n)
export const show = (n: number) => (Number.isFinite(n) ? String(Number(n.toFixed(2))) : '∞')
export const randomInt = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1))
export function integer(s: string, lo: number, hi: number, what = '数值') {
  const v = Number(s)
  if (!/^[+-]?\d+$/.test(s) || !Number.isSafeInteger(v) || v < lo || v > hi)
    throw new Error(`${what}须为 ${lo} 到 ${hi} 之间的整数。`)
  return v
}
export function numbers(s: string, min: number, max: number, lo: number, hi: number) {
  const tokens = s
    .trim()
    .split(/[\s,，、]+/)
    .filter(Boolean)
  if (tokens.length < min || tokens.length > max) throw new Error(`请填写 ${min} 至 ${max} 个数。`)
  return tokens.map((x) => integer(x, lo, hi))
}
export const arraySpec: InputSpec<number[]> = {
  label: '整数序列',
  hint: '输入 3 至 16 个整数，用空格或逗号隔开。取值范围为 −99 至 99。',
  sample: '42 18 65 32 78 24 56 10 86 48',
  random: () =>
    indices(10)
      .map(() => randomInt(5, 95))
      .join(' '),
  parse: ({ data }) => numbers(data, 3, 16, -99, 99),
}
