import type { Point } from './model'
export type Operation = '保留' | '替换' | '插入' | '删除'
export type Change = { op: Operation; from: string; to: string }
export type Option = { op: Operation; source: Point; cost: number }
export type EditScene = {
  kind: 'edits'
  source: string[]
  target: string[]
  cells: (number | null)[][]
  focus: Point
  options: Option[]
  path: Point[]
  script: Change[]
  tracing: boolean
}
