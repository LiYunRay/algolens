import { sorting } from './sorting'
import { points } from './points'
import { flow } from './flow'
import type { Study } from './model'

export const studies = [sorting, points, flow]
export const count = 10
export const maxBatch = 9999
export const benchPath = '#/problems/bench'
export const isBench = (hash: string) =>
  [benchPath, '#/problems', '#/problems/'].includes(hash.split('?')[0])

export interface Setup {
  study: Study
  size: number
  batch: number
  metric: number
  group: number
  trial: number
  other: number
  percent: number
}

export function readBench(hash: string): Setup {
  const params = new URLSearchParams(hash.split('?')[1])
  const study = studies.find((s) => s.id === params.get('study')) ?? studies[0]
  const { sizes, groups, metrics } = study
  function integer(name: string, min: number, max: number, fallback: number) {
    const raw = params.get(name)
    return raw && /^\d+$/.test(raw) && +raw >= min && +raw <= max ? +raw : fallback
  }
  const size = integer('size', 1, Math.max(...sizes), 0)
  const group = Math.max(
    0,
    groups.findIndex((g) => g.id === params.get('group')),
  )
  const other = groups.findIndex((g) => g.id === params.get('with'))
  const percent = integer('pct', 0, 100, 70)
  return {
    study,
    size: sizes.includes(size) ? size : sizes[Math.floor(sizes.length / 2)],
    group,
    metric: integer('metric', 0, metrics.length - 1, 0),
    batch: integer('batch', 1, maxBatch, 1),
    trial: integer('sample', 1, count, 1) - 1,
    other: other >= 0 && other !== group ? other : group === 0 ? 1 : 0,
    percent: percent % 10 === 0 ? percent : 70,
  }
}

export function benchLink({ study, size, batch, metric, group, trial, other, percent }: Setup) {
  const params = new URLSearchParams({
    study: study.id,
    size: String(size),
    batch: String(batch),
    metric: String(metric),
    group: study.groups[group].id,
    sample: String(trial + 1),
    with: study.groups[other].id,
    pct: String(percent),
  })
  return benchPath + '?' + params.toString()
}

// Pair rows by seed. A trial is computed once for the entire set of methods.
// Keep only counts and the input, never retain a batch of animation timelines.
export function runBatch(study: Study, size: number, batch: number) {
  return study.groups.map((group) =>
    Array.from({ length: count }, (_, i) => {
      const data = study.sample(size, group.id, (batch - 1) * count + i + 1)
      return { data, ...study.measure(data) }
    }),
  )
}
export type Trials = ReturnType<typeof runBatch>[number]

export function summarize(trials: Trials, metric: number) {
  const stats = trials[0].costs.map((_, m) => {
    const costs = trials.map((t) => t.costs[m][metric])
    return {
      min: Math.min(...costs),
      max: Math.max(...costs),
      total: costs.reduce((x, y) => x + y, 0),
    }
  })
  const best = Math.min(...stats.map((s) => s.total))
  const leaders = stats.flatMap((s, i) => (s.total === best ? [i] : []))
  // A counterexample must strictly beat *every* method tied for the lowest mean.
  const exceptions = trials.flatMap((t, i) => {
    const min = Math.min(...t.costs.map((row) => row[metric]))
    return leaders.every((m) => t.costs[m][metric] > min) ? [i] : []
  })
  return { stats, leaders, exceptions }
}
export type Summary = ReturnType<typeof summarize>

export function estimate(a: Summary, b: Summary, percent: number) {
  // Compare integer numerators before division, including all ties.
  const scores = a.stats.map(({ total }, i) => total * percent + b.stats[i].total * (100 - percent))
  const min = Math.min(...scores)
  return {
    means: scores.map((s) => s / (count * 100)),
    leaders: scores.flatMap((s, i) => (s === min ? [i] : [])),
  }
}
