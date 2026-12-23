import { indices, numbers, randomInt, type InputSpec } from './model'

// All ranges in these two lessons are inclusive, with zero-based endpoints.
export type Span = { lo: number; hi: number }
export type Result = Span & { sum: number }
export type Branch = Span & {
  depth: number
  parent?: number
  openedAt?: number
  answer?: Result
  returnedAt?: number
}
export type SubarrayScene = {
  kind: 'subarray'
  values: number[]
  best?: Result
  current?: Result
  cursor?: number
  complete?: boolean
} & (
  | { method: 'dp'; history: { ending: number; best: number; at: number }[] }
  | { method: 'divide'; tree: Branch[]; active: number; mid?: number }
)
export const sequence: InputSpec<number[]> = {
  label: '连续区间的收益',
  hint: '按顺序输入 1 至 12 个整数，每项为 −99 到 99。至少选一项。两种解法都会保留你的输入。',
  sample: '-2 1 -3 4 -1 2 1 -5 4',
  presets: [
    { label: '跨过中点', data: '-2 1 -3 4 -1 2 1 -5 4' },
    { label: '全是负数', data: '-8 -3 -6 -2 -5 -4' },
    { label: '并列最优', data: '2 -2 2 0 -3 2' },
    { label: '左半胜出', data: '4 3 -1 2 -9 2 1 -4' },
    { label: '仅一个数', data: '-7' },
  ],
  parse: ({ data }) => numbers(data, 1, 12, -99, 99),
  random: () =>
    indices(9)
      .map(() => randomInt(-9, 9))
      .join(' '),
}
export const interval = ({ lo, hi }: Span) => '[' + lo + ', ' + hi + ']'
// Prefer an earlier start, then an earlier end. Use the same rule at every merge.
export const better = (a: Result, b: Result): Result =>
  a.sum !== b.sum
    ? a.sum > b.sum
      ? a
      : b
    : a.lo !== b.lo
      ? a.lo < b.lo
        ? a
        : b
      : a.hi <= b.hi
        ? a
        : b
